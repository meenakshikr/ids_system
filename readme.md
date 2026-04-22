# AI-Based Intrusion Detection System

A full-stack Intrusion Detection System (IDS) that uses machine learning to detect cyberattacks in real-time with a React dashboard.

![Project Status](https://img.shields.io/badge/status-active-blue)
![License](https://img.shields.io/badge/license-MIT-green)

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Project Structure](#project-structure)
5. [Installation](#installation)
6. [How to Run](#how-to-run)
7. [Usage](#usage)
8. [ML Model Training](#ml-model-training)
9. [API Endpoints](#api-endpoints)
10. [Attack Types](#attack-types)
11. [Research Paper Points](#research-paper-points)
12. [Future Improvements](#future-improvements)
13. [License](#license)

---

## 🔍 Project Overview

This project demonstrates an AI-powered Intrusion Detection System that:
- Simulates various cyberattacks in a controlled environment
- Uses Machine Learning to classify requests as normal or malicious
- Provides real-time monitoring via WebSocket
- Maps detected attacks to vulnerabilities (CWE mappings)
- Recommends security fixes based on attack type

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Real-time Detection** | ML model predicts attacks as requests arrive |
| **Live Dashboard** | React-based UI with WebSocket updates |
| **Attack Simulation** | Simulates SQLi, XSS, Brute Force, DoS attacks |
| **Progress Bar** | Shows scan progress during attack simulation |
| **Vulnerability Mapping** | Maps attacks to CWE identifiers |
| **Feature Importance** | XAI-style analysis showing which features matter |
| **Request Cap** | Configurable max requests (default: 100) |
| **Clear Data** | Button to reset all stored requests |

---

## 🛠 Tech Stack

### Frontend
- **React** - UI framework
- **Vite** - Build tool
- **Recharts** - Charts and graphs
- **Socket.IO Client** - Real-time updates
- **Lucide React** - Icons

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **Socket.IO** - WebSocket server
- **Python 3** - ML processing

### Machine Learning
- **scikit-learn** - ML library
- **pandas** - Data processing
- **Models:** Random Forest, Decision Tree, Logistic Regression, Gradient Boosting

### Dataset
- **NSL-KDD** - Network intrusion detection dataset

---

## 📁 Project Structure

```
ids_mlProject/
├── .gitignore           # Git ignore rules
├── README.md           # This file
├── ids.py              # Empty placeholder
│
├── dataset/
│   ├── nsl-kdd/        # NSL-KDD dataset files
│   └── processed/     # Processed training data
│
├── frontend/           # React dashboard
│   ├── .env.example  # Environment variables template
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx           # Main app component
│       ├── App.css           # Styles
│       ├── main.jsx          # Entry point
│       └── components/       # React components
│           ├── Metrics.jsx
│           ├── AttackChart.jsx
│           ├── AttackAlerts.jsx
│           ├── LiveTraffic.jsx
│           └── VulnerabilityMap.jsx
│
├── logs/               # Request logs (generated at runtime)
│
├── models/             # Trained ML models
│   ├── ids_model.pkl
│   ├── metrics.json
│   └── feature_columns.pkl
│
├── notebooks/
│   └── experiment.ipynb   # Jupyter notebooks
│
├── scripts/           # Backend scripts
│   ├── attacks/     # Attack simulation scripts
│   │   ├── sql_injection.js
│   │   ├── xss_attack.js
│   │   ├── brute_force.js
│   │   └── dos_attack.js
│   ├── simulate.js  # Orchestrates attack simulation
│   ├── collect_data.js # Converts logs to CSV
│   ├── train_model.py  # ML model training
│   ├── predict.py      # Legacy prediction script
│   └── predict_realtime.py # Real-time prediction
│
└── server/           # Express server
    ├── .env.example # Environment variables template
    ├── package.json
    └── server.js     # Main server with API & WebSocket
```

---

## ⚙️ Installation

### Prerequisites
- Node.js (v16+)
- Python 3.8+
- npm

### Clone and Install

```bash
# Clone the repository
cd ids_mlProject

# Install Node dependencies
cd server && npm install
cd ../frontend && npm install
cd ..

# Copy environment files (optional - for custom paths)
cp server/.env.example server/.env
cp frontend/.env.example frontend/.env
```

---

## 🚀 How to Run

### Terminal 1 - Start Backend Server
```bash
cd server
node server.js
```

### Terminal 2 - Start Frontend Dashboard
```bash
cd frontend
npm run dev
```

### Access the Dashboard
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3000

---

## 📖 Usage

### 1. Dashboard Views

| Tab | Description |
|-----|-------------|
| **Home** | Overview with attack/request counts, Start Scan button |
| **Dashboard** | Detailed stats, charts, live traffic |
| **Attacks** | List of detected attacks |
| **Requests** | All HTTP requests |
| **Normal** | Normal traffic only |

### 2. Running a Scan

1. Open http://localhost:5173
2. Click **Start Scan** button
3. Watch the progress bar as attacks execute
4. View results in Dashboard tab

### 3. Clear Data

Click the trash icon in the header to clear all stored requests.

---

## 🤖 ML Model Training

### Training Commands

```bash
# Step 1: Collect data from logs
node scripts/collect_data.js

# Step 2: Train the model
python scripts/train_model.py
```

### Model Output

The training script outputs:
- **4 ML Models** - Random Forest, Decision Tree, Logistic Regression, Gradient Boosting
- **Metrics** - Accuracy, Precision, Recall, F1-Score
- **Best Model** - Selected based on F1-Score
- **Feature Importance** - Ranking of features used for detection

### Feature Engineering

| Feature | Description |
|---------|-------------|
| `url_length` | Length of the URL |
| `payload_length` | Size of request body |
| `param_count` | Number of query parameters |
| `has_special_chars` | Count of special characters |
| `has_long_value` | Payload > 100 bytes |
| `request_rate` | Requests per minute from same IP |

---

## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/stats` | GET | Get request statistics |
| `/api/requests` | GET | Get recent requests |
| `/api/alerts` | GET | Get attack alerts |
| `/api/metrics` | GET | Get ML model metrics |
| `/api/scan` | POST | Start attack simulation |
| `/api/clear` | POST | Clear all request data |
| `/api/predict` | POST | Single prediction |

---

## ⚔️ Attack Types

| Attack | Abbreviation | CWE | Description |
|--------|-------------|-----|-------------|
| SQL Injection | SQLi | CWE-89 | Malicious SQL commands |
| Cross-Site Scripting | XSS | CWE-79 | Script injection |
| Brute Force | BF | CWE-307 | Credential guessing |
| Denial of Service | DoS | CWE-400 | Service flooding |

---

## 📝 Research Paper Points

For academic presentations, this project covers:

1. **Machine Learning in Cybersecurity**
   - Supervised learning for intrusion detection
   - Model comparison (RF, DT, LR, GB)

2. **Feature Engineering**
   - Extracting meaningful features from HTTP requests
   - Feature importance analysis (XAI)

3. **Attack Simulation**
   - Ethical controlled environment
   - Realistic attack patterns

4. **Vulnerability Mapping**
   - CWE identifiers
   - Remediation recommendations

5. **Real-time Systems**
   - WebSocket for live updates
   - Express.js + React integration

---

## 🔮 Future Improvements

- [ ] Add proper train/test split for realistic accuracy
- [ ] Network packet capture (tcpdump/pcap)
- [ ] Rule-based detection (Suricata integration)
- [ ] Email/Slack alerting
- [ ] User authentication
- [ ] Docker containerization
- [ ] Kubernetes deployment

---

## 📄 License

MIT License - See LICENSE file for details.

---

## 👤 Author

Your Name
- GitHub: [your-username]
- Email: your-email@example.com

---

## 🙏 Acknowledgments

- NSL-KDD Dataset
- scikit-learn Documentation
- Express.js and React Communities# ids_system
