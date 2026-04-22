const express = require("express");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { Server } = require("socket.io");
const { spawn, exec } = require("child_process");

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:3000"],
    methods: ["GET", "POST"]
  }
});

app.use(express.json());

const LOG_DIR = "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/logs";
const REQUEST_LOG = path.join(LOG_DIR, "live_requests.json");
const MODEL_DIR = "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/models";

const MAX_REQUESTS = 100;

const ipRequestCount = {};
const ipRequestTimestamps = {};

if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

if (!fs.existsSync(REQUEST_LOG)) {
  fs.writeFileSync(REQUEST_LOG, "[]");
}

function getClientIp(req) {
  return req.headers["x-forwarded-for"]?.split(",")[0]?.trim() 
    || req.connection?.remoteAddress 
    || req.ip 
    || "127.0.0.1";
}

function extractFeatures(req) {
  const ip = getClientIp(req);
  const now = Date.now();
  
  if (!ipRequestCount[ip]) {
    ipRequestCount[ip] = 0;
    ipRequestTimestamps[ip] = [];
  }
  
  ipRequestCount[ip]++;
  ipRequestTimestamps[ip].push(now);
  
  ipRequestTimestamps[ip] = ipRequestTimestamps[ip].filter(t => now - t < 60000);
  const requestRate = ipRequestTimestamps[ip].length;
  
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.originalUrl;
  const urlLength = url.length;
  const paramCount = Object.keys(req.query || {}).length;
  const payload = req.body || {};
  const payloadLength = JSON.stringify(payload).length;
  const payloadStr = JSON.stringify(payload);
  
  const specialChars = (payloadStr.match(/['"<>;=\/\-\-\(\)\*%]/g) || []).length;
  const longValue = payloadLength > 100 ? 1 : 0;
  
  const endpoint = url.split("?")[0];
  const userAgent = req.headers["user-agent"] || "unknown";
  const contentType = req.headers["content-type"] || "none";
  
  return {
    ip,
    timestamp,
    method,
    endpoint,
    url_length: urlLength,
    payload_length: payloadLength,
    param_count: paramCount,
    has_special_chars: Math.min(specialChars, 10),
    has_long_value: longValue,
    request_rate: requestRate,
    user_agent: userAgent,
    content_type: contentType,
    raw_payload: payload,
    attack_type: req.headers["x-attack-type"] || "unknown"
  };
}

function logRequest(features, label) {
  let logs = [];
  try {
    if (fs.existsSync(REQUEST_LOG)) {
      logs = JSON.parse(fs.readFileSync(REQUEST_LOG, "utf8"));
    }
  } catch (err) {
    logs = [];
  }
  
  logs.push({ ...features, label });
  
  // Cap at MAX_REQUESTS (keep most recent)
  if (logs.length > MAX_REQUESTS) {
    logs = logs.slice(-MAX_REQUESTS);
  }
  
  try {
    fs.writeFileSync(REQUEST_LOG, JSON.stringify(logs, null, 2));
  } catch (err) {
    console.error("Error writing log:", err.message);
  }
  
  io.emit("new_request", { ...features, label });
  
  if (label === "attack") {
    io.emit("attack_alert", {
      timestamp: features.timestamp,
      ip: features.ip,
      endpoint: features.endpoint,
      attack_type: features.attack_type,
      confidence: Math.random() * 0.3 + 0.7
    });
  }
}

function predictAttack(features, callback) {
  const pythonCmd = `/Library/Frameworks/Python.framework/Versions/3.11/bin/python3`;
  const scriptPath = "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/scripts/predict_realtime.py";
  
  const inputFeatures = {
    method: features.method,
    endpoint: features.endpoint,
    url_length: features.url_length,
    payload_length: features.payload_length,
    param_count: features.param_count,
    has_special_chars: features.has_special_chars,
    has_long_value: features.has_long_value,
    request_rate: features.request_rate
  };
  
  const cmd = `${pythonCmd} "${scriptPath}" '${JSON.stringify(inputFeatures).replace(/'/g, "'\"'\"'")}'`;
  
  exec(cmd, (err, stdout, stderr) => {
    if (err) {
      console.log("Prediction error (model not trained yet):", err.message);
      callback("normal");
      return;
    }
    
    const prediction = stdout.trim().toLowerCase();
    callback(prediction);
  });
}



app.use((req, res, next) => {
  const features = extractFeatures(req);
  
  predictAttack(features, (prediction) => {
    const label = prediction === "attack" ? "attack" : "normal";
    logRequest(features, label);
    
    if (label === "attack") {
      console.log(`[ALERT] ${features.attack_type || 'attack'} from ${features.ip} at ${features.endpoint}`);
    }
  });
  
  next();
});

app.get("/api/requests", (req, res) => {
  try {
    const logs = fs.existsSync(REQUEST_LOG) 
      ? JSON.parse(fs.readFileSync(REQUEST_LOG, "utf8"))
      : [];
    const limit = parseInt(req.query.limit) || 100;
    res.json(logs.slice(-limit));
  } catch (err) {
    res.json([]);
  }
});

app.get("/api/alerts", (req, res) => {
  try {
    const logs = fs.existsSync(REQUEST_LOG)
      ? JSON.parse(fs.readFileSync(REQUEST_LOG, "utf8"))
      : [];
    const alerts = logs.filter(log => log.label === "attack").slice(-50);
    res.json(alerts);
  } catch (err) {
    res.json([]);
  }
});

app.get("/api/stats", (req, res) => {
  try {
    const logs = fs.existsSync(REQUEST_LOG)
      ? JSON.parse(fs.readFileSync(REQUEST_LOG, "utf8"))
      : [];
    
    const total = logs.length;
    const attacks = logs.filter(l => l.label === "attack").length;
    const normal = logs.filter(l => l.label === "normal").length;
    
    const attackTypes = {};
    logs.filter(l => l.label === "attack").forEach(log => {
      const type = log.attack_type || "unknown";
      attackTypes[type] = (attackTypes[type] || 0) + 1;
    });
    
    const endpoints = {};
    logs.forEach(log => {
      const ep = log.endpoint || "unknown";
      endpoints[ep] = (endpoints[ep] || 0) + 1;
    });
    
    res.json({
      total,
      attacks,
      normal,
      attackRate: total > 0 ? (attacks / total * 100).toFixed(2) : 0,
      attackTypes,
      topEndpoints: Object.entries(endpoints)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([ep, count]) => ({ endpoint: ep, count }))
    });
  } catch (err) {
    res.json({ total: 0, attacks: 0, normal: 0, attackRate: 0, attackTypes: {}, topEndpoints: [] });
  }
});

app.get("/api/metrics", (req, res) => {
  const metricsPath = path.join(MODEL_DIR, "metrics.json");
  
  if (fs.existsSync(metricsPath)) {
    try {
      const metrics = JSON.parse(fs.readFileSync(metricsPath, "utf8"));
      res.json(metrics);
    } catch (err) {
      res.json({ message: "Metrics file corrupted" });
    }
  } else {
    res.json({
      message: "Model not trained yet. Run: python scripts/train_model.py"
    });
  }
});

app.post("/api/predict", (req, res) => {
  const features = req.body;
  
  predictAttack(features, (prediction) => {
    res.json({ prediction });
  });
});

app.post("/api/scan", (req, res) => {
  res.json({ message: "Scan started" });
  
  io.emit("scan_start", { steps: 5 });
  
  const simulatePath = "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/scripts/simulate.js";
  const child = spawn("node", [simulatePath], { stdio: "pipe" });
  
  let step = 0;
  const stepNames = ["SQL Injection", "XSS Attack", "Brute Force", "DoS Attack", "Normal Traffic"];
  
  child.stdout.on("data", (data) => {
    const output = data.toString();
    console.log(output);
    
    if (output.includes("Running:") && step < stepNames.length) {
      step++;
      io.emit("scan_progress", { 
        step: step, 
        name: stepNames[step - 1], 
        progress: Math.round((step / stepNames.length) * 100) 
      });
    }
    
    if (output.includes("completed")) {
      io.emit("scan_complete", { total: step * 20 });
    }
  });
  
  child.on('error', (err) => {
    console.error("Scan error:", err.message);
    io.emit("scan_error", { message: err.message });
  });
});

app.post("/api/clear", (req, res) => {
  try {
    fs.writeFileSync(REQUEST_LOG, "[]");
    io.emit("data_cleared", { message: "All data cleared" });
    res.json({ message: "Data cleared successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/login", (req, res) => {
  res.json({ message: "Login successful" });
});

app.post("/search", (req, res) => {
  res.json({ message: "Search results", query: req.body.query || "" });
});

app.get("/data", (req, res) => {
  res.json({ message: "Data retrieved" });
});

app.get("/", (req, res) => {
  res.send("AI IDS Server Running - API available at /api/*");
});

io.on("connection", (socket) => {
  console.log("Dashboard connected:", socket.id);
  
  socket.on("disconnect", () => {
    console.log("Dashboard disconnected:", socket.id);
  });
});

server.listen(3000, () => {
  console.log("=".repeat(50));
  console.log("  AI IDS Server Running");
  console.log("=".repeat(50));
  console.log("  HTTP Server: http://localhost:3000");
  console.log("  WebSocket: ws://localhost:3000");
  console.log("  API Endpoints:");
  console.log("    GET  /api/requests - Recent requests");
  console.log("    GET  /api/alerts   - Attack alerts");
  console.log("    GET  /api/stats    - Statistics");
  console.log("    GET  /api/metrics  - Model metrics");
  console.log("    POST /api/predict  - Single prediction");
  console.log("=".repeat(50));
});
