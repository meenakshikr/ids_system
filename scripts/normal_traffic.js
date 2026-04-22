const http = require("http");
const fs = require("fs");
const path = require("path");

const SERVER_HOST = "localhost";
const SERVER_PORT = 3000;
const LOG_DIR = "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/logs";
const LOG_FILE = path.join(LOG_DIR, "normal.json");

if (!fs.existsSync(LOG_DIR)) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
}

const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15",
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Firefox/122.0",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/122.0 Gecko/20100101 Firefox/122.0",
  "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148"
];

const SEARCH_QUERIES = [
  "laptop", "phone", "headphones", "keyboard", "mouse",
  "monitor", "camera", "tablet", "printer", "speaker",
  "charger", "cable", "memory card", "external drive", "webcam",
  "smartwatch", "fitness tracker", "router", "keyboard cover", "screen protector"
];

const USERNAMES = ["john_doe", "jane_smith", "alex_jones", "mike_wilson", "sarah_brown", "emily_davis", "chris_miller"];
const PASSWORDS = ["SecurePass123!", "MyP@ssw0rd!", "Str0ngP@ss!", "ValidCr3den7!", "Secure123$", "P@ssword456!", "MyS3cur3P@ss!"];

function sendRequest(endpoint, method, payload, userAgent, callback) {
  const data = payload ? JSON.stringify(payload) : null;
  const options = {
    hostname: SERVER_HOST,
    port: SERVER_PORT,
    path: endpoint,
    method: method,
    headers: {
      "Content-Type": "application/json",
      "Content-Length": data ? Buffer.byteLength(data) : 0,
      "User-Agent": userAgent,
      "X-Request-Label": "normal"
    }
  };

  const req = http.request(options, (res) => {
    let body = "";
    res.on("data", (chunk) => { body += chunk; });
    res.on("end", () => callback(null, res.statusCode, body));
  });

  req.on("error", (err) => callback(err));
  
  if (data) {
    req.write(data);
  }
  req.end();
}

function generateRandomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateNormalPayload() {
  const type = generateRandomInt(1, 4);
  
  switch(type) {
    case 1:
      return {
        username: USERNAMES[generateRandomInt(0, USERNAMES.length - 1)],
        password: PASSWORDS[generateRandomInt(0, PASSWORDS.length - 1)]
      };
    case 2:
      return { query: SEARCH_QUERIES[generateRandomInt(0, SEARCH_QUERIES.length - 1)] };
    case 3:
      return { 
        search: SEARCH_QUERIES[generateRandomInt(0, SEARCH_QUERIES.length - 1)],
        filter: ["price_low", "price_high", "newest", "popular"][generateRandomInt(0, 3)]
      };
    case 4:
      return { 
        page: generateRandomInt(1, 10),
        limit: generateRandomInt(10, 50)
      };
    default:
      return { query: SEARCH_QUERIES[generateRandomInt(0, SEARCH_QUERIES.length - 1)] };
  }
}

function generateAnomalousPayload() {
  const type = generateRandomInt(1, 5);
  
  switch(type) {
    case 1:
      return { query: SEARCH_QUERIES[generateRandomInt(0, SEARCH_QUERIES.length - 1)] + " ".repeat(500) };
    case 2:
      return { 
        data: "x".repeat(generateRandomInt(5000, 10000)) 
      };
    case 3:
      const params = {};
      for (let i = 0; i < generateRandomInt(20, 50); i++) {
        params[`param${i}`] = `value${i}`;
      }
      return params;
    case 4:
      return { query: "a".repeat(generateRandomInt(1000, 5000)) };
    case 5:
      return { 
        repeated: Array(100).fill("data").join(",") 
      };
    default:
      return { query: SEARCH_QUERIES[generateRandomInt(0, SEARCH_QUERIES.length - 1)] };
  }
}

function runNormalTraffic(normalCount = 50, anomalyCount = 10, minDelay = 100, maxDelay = 500) {
  const logs = [];
  const requests = [];
  
  console.log(`Generating ${normalCount + anomalyCount} requests (${normalCount} normal, ${anomalyCount} anomalous)...`);
  
  for (let i = 0; i < normalCount; i++) {
    requests.push({ isAnomaly: false, priority: i });
  }
  
  for (let i = 0; i < anomalyCount; i++) {
    requests.push({ isAnomaly: true, priority: normalCount + i });
  }
  
  requests.sort((a, b) => a.priority - b.priority);
  
  requests.forEach((req, index) => {
    setTimeout(() => {
      const userAgent = USER_AGENTS[generateRandomInt(0, USER_AGENTS.length - 1)];
      const endpoints = ["/login", "/search", "/data"];
      const endpoint = endpoints[generateRandomInt(0, endpoints.length - 1)];
      const method = endpoint === "/data" && Math.random() > 0.7 ? "GET" : "POST";
      const payload = req.isAnomaly ? generateAnomalousPayload() : generateNormalPayload();
      
      sendRequest(endpoint, method, payload, userAgent, (err, statusCode, body) => {
        logs.push({
          timestamp: new Date().toISOString(),
          type: req.isAnomaly ? "anomaly" : "normal",
          endpoint: endpoint,
          method: method,
          payload: typeof payload === 'object' && payload.password ? { ...payload, password: "***" } : payload,
          payload_length: JSON.stringify(payload).length,
          url_length: endpoint.length + (payload.query ? payload.query.length : 0),
          status: statusCode || "error",
          error: err ? err.message : null
        });
        
        if (logs.length === normalCount + anomalyCount) {
          saveLogs(logs);
        }
      });
    }, index * generateRandomInt(minDelay, maxDelay));
  });
}

function saveLogs(logs) {
  fs.writeFileSync(LOG_FILE, JSON.stringify(logs, null, 2));
  console.log(`Normal traffic generation complete. ${logs.length} requests logged.`);
}

runNormalTraffic(20, 5, 200, 500);
