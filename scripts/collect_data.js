const fs = require("fs");
const path = require("path");

const LOG_DIR = "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/logs";
const OUTPUT_DIR = "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/dataset/processed";
const OUTPUT_CSV = path.join(OUTPUT_DIR, "requests.csv");

const FEATURES = [
  "timestamp",
  "method",
  "endpoint",
  "url_length",
  "payload_length",
  "param_count",
  "has_special_chars",
  "has_long_value",
  "request_rate",
  "attack_type",
  "label"
];

function escapeCSV(value) {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function loadJSON(filename) {
  const filePath = path.join(LOG_DIR, filename);
  if (!fs.existsSync(filePath)) {
    console.log(`  Warning: ${filename} not found, skipping`);
    return [];
  }
  try {
    const data = fs.readFileSync(filePath, "utf8");
    return JSON.parse(data);
  } catch (err) {
    console.log(`  Error reading ${filename}: ${err.message}`);
    return [];
  }
}

function hasSpecialChars(str) {
  if (!str) return 0;
  const specialPattern = /['"<>;=\/\-\-\(\)\*%]/g;
  const matches = str.match(specialPattern);
  return matches ? Math.min(matches.length, 10) : 0;
}

function hasLongValue(obj, threshold = 100) {
  if (!obj) return 0;
  const str = JSON.stringify(obj);
  return str.length > threshold ? 1 : 0;
}

function countParams(obj) {
  if (!obj || typeof obj !== 'object') return 0;
  return Object.keys(obj).length;
}

function extractFeatures(record, defaultLabel = "normal") {
  const payload = record.payload || {};
  const payloadStr = JSON.stringify(payload);
  
  const endpoint = record.endpoint || "/";
  const method = record.method || "POST";
  const payloadLength = record.payload_length || payloadStr.length;
  const urlLength = record.url_length || endpoint.length + payloadStr.length;
  
  const specialChars = hasSpecialChars(payloadStr);
  const longValue = hasLongValue(payload);
  const paramCount = countParams(payload);
  
  const requestRate = record.request_number || 1;
  
  const attackType = record.type || defaultLabel;
  const label = defaultLabel;

  return {
    timestamp: record.timestamp || new Date().toISOString(),
    method: method,
    endpoint: endpoint,
    url_length: urlLength,
    payload_length: payloadLength,
    param_count: paramCount,
    has_special_chars: specialChars,
    has_long_value: longValue,
    request_rate: requestRate,
    attack_type: attackType,
    label: label
  };
}

function loadAndMergeLogs() {
  console.log("Loading log files...\n");
  
  const sqlLogs = loadJSON("attack_sql.json");
  console.log(`  SQL Injection logs: ${sqlLogs.length}`);
  
  const xssLogs = loadJSON("attack_xss.json");
  console.log(`  XSS logs: ${xssLogs.length}`);
  
  const bruteLogs = loadJSON("attack_brute.json");
  console.log(`  Brute Force logs: ${bruteLogs.length}`);
  
  const dosLogs = loadJSON("attack_dos.json");
  console.log(`  DoS logs: ${dosLogs.length}`);
  
  const normalLogs = loadJSON("normal.json");
  console.log(`  Normal logs: ${normalLogs.length}`);

  const merged = [];

  sqlLogs.forEach(log => {
    merged.push(extractFeatures(log, "attack"));
  });

  xssLogs.forEach(log => {
    merged.push(extractFeatures(log, "attack"));
  });

  bruteLogs.forEach(log => {
    merged.push(extractFeatures(log, "attack"));
  });

  dosLogs.forEach(log => {
    merged.push(extractFeatures(log, "attack"));
  });

  normalLogs.forEach(log => {
    merged.push(extractFeatures(log, log.type === "anomaly" ? "attack" : "normal"));
  });

  return merged;
}

function saveToCSV(data) {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const header = FEATURES.join(",");
  const rows = data.map(record => {
    return FEATURES.map(feature => escapeCSV(record[feature])).join(",");
  });

  const csv = [header, ...rows].join("\n");
  fs.writeFileSync(OUTPUT_CSV, csv);

  console.log(`\nCSV saved to: ${OUTPUT_CSV}`);
  console.log(`Total records: ${data.length}`);
  
  const normalCount = data.filter(r => r.label === "normal").length;
  const attackCount = data.filter(r => r.label === "attack").length;
  console.log(`  Normal: ${normalCount}`);
  console.log(`  Attack: ${attackCount}`);
}

function showSummary(data) {
  console.log("\n" + "=".repeat(50));
  console.log("  DATASET SUMMARY");
  console.log("=".repeat(50));
  
  const attackTypes = {};
  data.forEach(r => {
    const type = r.attack_type || "unknown";
    if (!attackTypes[type]) attackTypes[type] = 0;
    attackTypes[type]++;
  });

  console.log("\nAttack type distribution:");
  Object.entries(attackTypes).forEach(([type, count]) => {
    console.log(`  ${type}: ${count}`);
  });

  console.log("\nFeature statistics:");
  console.log(`  URL length - avg: ${(data.reduce((a, r) => a + r.url_length, 0) / data.length).toFixed(2)}`);
  console.log(`  Payload length - avg: ${(data.reduce((a, r) => a + r.payload_length, 0) / data.length).toFixed(2)}`);
  console.log(`  Special chars - avg: ${(data.reduce((a, r) => a + r.has_special_chars, 0) / data.length).toFixed(2)}`);
  console.log(`  Long values detected: ${data.reduce((a, r) => a + r.has_long_value, 0)}`);
}

function collect() {
  console.log("=".repeat(50));
  console.log("  DATA COLLECTION - JSON to CSV");
  console.log("  (Features: url_length, payload_length, param_count,");
  console.log("   has_special_chars, has_long_value, request_rate)");
  console.log("=".repeat(50));
  console.log("");

  const data = loadAndMergeLogs();
  
  if (data.length === 0) {
    console.log("No data found! Run simulate.js first.");
    return;
  }

  saveToCSV(data);
  showSummary(data);

  console.log("\n" + "=".repeat(50));
  console.log("  Next steps:");
  console.log("=".repeat(50));
  console.log("  1. Review dataset/processed/requests.csv");
  console.log("  2. Run: python scripts/train_model.py");
  console.log("  3. Start dashboard: cd frontend && npm run dev");
  console.log("");
}

collect();
