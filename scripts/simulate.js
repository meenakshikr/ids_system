const { exec, spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const LOG_DIR = "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/logs";
const LOG_FILES = [
  "attack_sql.json",
  "attack_xss.json",
  "attack_brute.json",
  "attack_dos.json",
  "normal.json",
  "live_requests.json"
];

const SCRIPTS = [
  { name: "SQL Injection", path: "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/scripts/attacks/sql_injection.js", wait: 5000 },
  { name: "XSS Attack", path: "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/scripts/attacks/xss_attack.js", wait: 5000 },
  { name: "Brute Force", path: "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/scripts/attacks/brute_force.js", wait: 8000 },
  { name: "DoS Attack", path: "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/scripts/attacks/dos_attack.js", wait: 5000 },
  { name: "Normal Traffic", path: "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/scripts/normal_traffic.js", wait: 5000 }
];

const SERVER_PATH = "/Users/meenakshikumar/Desktop/machineLearning/ids_mlProject/server/server.js";

function clearLogs() {
  console.log("Clearing attack logs (keeping live_requests.json)...\n");
  
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    console.log(`Created logs directory: ${LOG_DIR}`);
  }
  
  // Only clear attack-specific logs, NOT live_requests.json
  const attackLogFiles = ["attack_sql.json", "attack_xss.json", "attack_brute.json", "attack_dos.json", "normal.json"];
  
  attackLogFiles.forEach((file) => {
    const filePath = path.join(LOG_DIR, file);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  });
  
  console.log("Attack logs cleared. Historical data preserved.\n");
}

function runScript(script) {
  return new Promise((resolve) => {
    console.log(`\n>>> Running: ${script.name}`);
    
    const child = spawn("node", [script.path], { stdio: "inherit" });
    
    child.on('error', (err) => {
      console.error(`Error running ${script.name}: ${err.message}`);
    });
    
    setTimeout(() => {
      console.log(`<<< ${script.name} completed`);
      resolve();
    }, script.wait);
  });
}

async function startServer() {
  return new Promise((resolve) => {
    console.log("\n" + "=".repeat(50));
    console.log("  Starting IDS Server...");
    console.log("=".repeat(50) + "\n");
    
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
    }
    
    const server = spawn("node", [SERVER_PATH], { stdio: "pipe" });
    
    server.stdout.on("data", (data) => {
      console.log(`[Server] ${data}`);
      if (data.toString().includes("Server Running")) {
        setTimeout(() => resolve(server), 1000);
      }
    });
    
    server.stderr.on("data", (data) => {
      console.error(`[Server Error] ${data}`);
    });
    
    setTimeout(() => resolve(server), 3000);
  });
}

async function simulate() {
  console.log("=".repeat(50));
  console.log("  ATTACK SIMULATION SYSTEM");
  console.log("  Realistic IDS Training Data Generator");
  console.log("=".repeat(50));

  clearLogs();

  let server;
  try {
    server = await startServer();
  } catch (err) {
    console.error("Failed to start server:", err.message);
    console.log("\nMake sure the server file exists at:");
    console.log(SERVER_PATH);
    return;
  }

  console.log("\n" + "=".repeat(50));
  console.log("  Starting Attack Simulations");
  console.log("  Watch dashboard at http://localhost:5173");
  console.log("=".repeat(50) + "\n");

  for (const script of SCRIPTS) {
    await runScript(script);
    await new Promise(resolve => setTimeout(resolve, 1500));
  }

  console.log("\n" + "=".repeat(50));
  console.log("  All Simulations Complete!");
  console.log("=".repeat(50));
  console.log("\nServer is still running. Access:");
  console.log("  - Dashboard: http://localhost:5173");
  console.log("  - API: http://localhost:3000/api/stats");
  console.log("\nTo stop server: pkill -f 'node.*server.js'");
  console.log("\nNext steps:");
  console.log("  1. Review dashboard for live results");
  console.log("  2. Run: node scripts/collect_data.js");
  console.log("  3. Run: python scripts/train_model.py");
  console.log("");
}

simulate().catch(console.error);
