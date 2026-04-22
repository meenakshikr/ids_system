import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { Shield, Activity, AlertTriangle, BarChart3, Globe, Clock, Play, LayoutDashboard, AlertCircle, List, CheckCircle, Trash2, RefreshCw } from 'lucide-react';
import Metrics from './components/Metrics';
import LiveTraffic from './components/LiveTraffic';
import AttackAlerts from './components/AttackAlerts';
import AttackChart from './components/AttackChart';
import VulnerabilityMap from './components/VulnerabilityMap';
import './App.css';
import './components/styles.css';

const API_BASE = 'http://localhost:3000';
const socket = io(API_BASE);

function App() {
  const [view, setView] = useState('home');
  const [stats, setStats] = useState({ total: 0, attacks: 0, normal: 0, attackRate: 0 });
  const [alerts, setAlerts] = useState([]);
  const [requests, setRequests] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');

  useEffect(() => {
    socket.on('connect', () => setConnectionStatus('connected'));
    socket.on('disconnect', () => setConnectionStatus('disconnected'));

    socket.on('new_request', (data) => {
      setRequests(prev => [...prev.slice(-99), data]);
      setStats(prev => {
        const newTotal = prev.total + 1;
        const newAttacks = data.label === 'attack' ? prev.attacks + 1 : prev.attacks;
        return {
          total: newTotal,
          attacks: newAttacks,
          normal: data.label === 'normal' ? prev.normal + 1 : prev.normal,
          attackRate: ((newAttacks / newTotal) * 100).toFixed(2)
        };
      });
    });

    socket.on('attack_alert', (data) => {
      setAlerts(prev => [...prev.slice(-99), data]);
    });

    socket.on('scan_start', (data) => {
      setIsScanning(true);
      setScanProgress(0);
      setCurrentStep('Initializing...');
    });

    socket.on('scan_progress', (data) => {
      setScanProgress(data.progress);
      setCurrentStep(data.name);
    });

    socket.on('scan_complete', (data) => {
      setIsScanning(false);
      setScanProgress(100);
      setCurrentStep('Complete!');
      setTimeout(() => {
        setScanProgress(0);
        setCurrentStep('');
      }, 2000);
    });

    socket.on('scan_error', (data) => {
      setIsScanning(false);
      setScanProgress(0);
      setCurrentStep('Error: ' + data.message);
    });

    socket.on('data_cleared', () => {
      setStats({ total: 0, attacks: 0, normal: 0, attackRate: 0 });
      setRequests([]);
      setAlerts([]);
    });

    loadHistoricalData();

    const interval = setInterval(loadHistoricalData, 10000);

    return () => {
      socket.off('connect');
      socket.off('disconnect');
      socket.off('new_request');
      socket.off('attack_alert');
      socket.off('scan_start');
      socket.off('scan_progress');
      socket.off('scan_complete');
      socket.off('scan_error');
      socket.off('data_cleared');
      clearInterval(interval);
    };
  }, []);

  const loadHistoricalData = async () => {
    try {
      const [statsRes, requestsRes, alertsRes] = await Promise.all([
        fetch(`${API_BASE}/api/stats`),
        fetch(`${API_BASE}/api/requests?limit=100`),
        fetch(`${API_BASE}/api/alerts`)
      ]);

      const statsData = await statsRes.json();
      const requestsData = await requestsRes.json();
      const alertsData = await alertsRes.json();

      setStats({
        total: statsData.total || 0,
        attacks: statsData.attacks || 0,
        normal: statsData.normal || 0,
        attackRate: statsData.attackRate || 0
      });

      setRequests(requestsData || []);
      setAlerts(alertsData || []);
    } catch (err) {
      console.error('Failed to load historical data:', err);
    }
  };

  const handleStartScan = async () => {
    setIsScanning(true);
    setScanProgress(0);
    setCurrentStep('Starting...');
    try {
      await fetch(`${API_BASE}/api/scan`, { method: 'POST' });
    } catch (err) {
      console.log('Scan API not available, running simulate.js manually');
      setIsScanning(false);
    }
  };

  const handleClearData = async () => {
    if (window.confirm('Are you sure you want to clear all data?')) {
      try {
        await fetch(`${API_BASE}/api/clear`, { method: 'POST' });
      } catch (err) {
        console.error('Failed to clear data:', err);
      }
    }
  };

  const renderHome = () => (
    <div className="home-view">
      {isScanning && (
        <div className="scan-progress-container">
          <div className="scan-progress">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${scanProgress}%` }} />
            </div>
            <span className="progress-text">{currentStep} - {scanProgress}%</span>
          </div>
        </div>
      )}
      
      <div className="home-stats">
        <div className="home-stat-card" onClick={() => setView('attacks')}>
          <AlertTriangle size={40} />
          <span className="home-stat-value">{stats.attacks}</span>
          <span className="home-stat-label">Attacks</span>
        </div>
        <div className="home-stat-card" onClick={() => setView('requests')}>
          <Activity size={40} />
          <span className="home-stat-value">{stats.total}</span>
          <span className="home-stat-label">Requests</span>
        </div>
        <div className="home-stat-card" onClick={() => setView('normal')}>
          <CheckCircle size={40} />
          <span className="home-stat-value">{stats.normal}</span>
          <span className="home-stat-label">Normal</span>
        </div>
      </div>

      <div className="home-attack-rate">
        <span>Attack Rate: {stats.attackRate}%</span>
        {parseFloat(stats.attackRate) > 50 && <AlertTriangle size={20} color="#ff4d4d" />}
      </div>

      <div className="home-actions">
        <button className="scan-button" onClick={handleStartScan} disabled={isScanning}>
          <Play size={24} />
          {isScanning ? 'Scanning...' : 'Start Scan'}
        </button>
        <button className="dashboard-button" onClick={() => setView('dashboard')}>
          <LayoutDashboard size={24} />
          View Dashboard
        </button>
      </div>
    </div>
  );

  const renderDashboard = () => (
    <>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon"><Activity size={24} /></div>
          <div className="stat-info">
            <span className="stat-value">{stats.total}</span>
            <span className="stat-label">Total Requests</span>
          </div>
        </div>
        <div className="stat-card attack">
          <div className="stat-icon"><AlertTriangle size={24} /></div>
          <div className="stat-info">
            <span className="stat-value">{stats.attacks}</span>
            <span className="stat-label">Attacks</span>
          </div>
        </div>
        <div className="stat-card normal">
          <div className="stat-icon"><Globe size={24} /></div>
          <div className="stat-info">
            <span className="stat-value">{stats.normal}</span>
            <span className="stat-label">Normal</span>
          </div>
        </div>
        <div className="stat-card rate">
          <div className="stat-icon"><BarChart3 size={24} /></div>
          <div className="stat-info">
            <span className="stat-value">{stats.attackRate}%</span>
            <span className="stat-label">Attack Rate</span>
          </div>
        </div>
      </div>

      <div className="charts-row">
        <Metrics />
        <AttackChart />
      </div>

      <div className="alerts-section">
        <h2><AlertTriangle size={20} /> Recent Alerts</h2>
        <AttackAlerts alerts={alerts} />
      </div>

      <div className="bottom-row">
        <div className="live-traffic-section">
          <h2><Clock size={20} /> Live Traffic</h2>
          <LiveTraffic requests={requests} />
        </div>
        <div className="vuln-section">
          <h2><Shield size={20} /> Vulnerability Analysis</h2>
          <VulnerabilityMap alerts={alerts} />
        </div>
      </div>
    </>
  );

  const renderAttacks = () => (
    <div className="detail-view">
      <h2><AlertTriangle size={24} /> Attack Details</h2>
      <AttackAlerts alerts={alerts} />
    </div>
  );

  const renderRequests = () => (
    <div className="detail-view">
      <h2><List size={24} /> All Requests</h2>
      <LiveTraffic requests={requests} />
    </div>
  );

  const renderNormal = () => (
    <div className="detail-view">
      <h2><CheckCircle size={24} /> Normal Traffic</h2>
      <LiveTraffic requests={requests.filter(r => r.label === 'normal')} />
    </div>
  );

  const renderContent = () => {
    switch (view) {
      case 'home': return renderHome();
      case 'dashboard': return renderDashboard();
      case 'attacks': return renderAttacks();
      case 'requests': return renderRequests();
      case 'normal': return renderNormal();
      default: return renderHome();
    }
  };

  return (
    <div className="dashboard">
      <header className="header">
        <div className="header-content">
          <div className="logo">
            <Shield size={32} />
            <h1>AI-Based Intrusion Detection System</h1>
          </div>
          <div className="nav-tabs">
            <button className={view === 'home' ? 'active' : ''} onClick={() => setView('home')}>Home</button>
            <button className={view === 'dashboard' ? 'active' : ''} onClick={() => setView('dashboard')}>Dashboard</button>
            <button className={view === 'attacks' ? 'active' : ''} onClick={() => setView('attacks')}>Attacks</button>
            <button className={view === 'requests' ? 'active' : ''} onClick={() => setView('requests')}>Requests</button>
            <button className={view === 'normal' ? 'active' : ''} onClick={() => setView('normal')}>Normal</button>
          </div>
          <div className="header-actions">
            <button className="clear-button" onClick={handleClearData} title="Clear All Data">
              <Trash2 size={18} />
            </button>
            <div className="status">
              <span className={`status-indicator ${connectionStatus}`}></span>
              <span>{connectionStatus === 'connected' ? 'Live' : connectionStatus}</span>
            </div>
          </div>
        </div>
      </header>

      <main className="main-content">
        {renderContent()}
      </main>
    </div>
  );
}

export default App;
