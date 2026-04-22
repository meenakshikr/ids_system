import { AlertTriangle, Shield, Zap, Lock } from 'lucide-react';

const ATTACK_INFO = {
  'sql_injection': {
    icon: Zap,
    color: '#ff4d4d',
    title: 'SQL Injection',
    description: 'Malicious SQL code inserted into queries',
    severity: 'High',
    cwe: 'CWE-89',
    recommendation: 'Use parameterized queries and input validation'
  },
  'xss': {
    icon: AlertTriangle,
    color: '#ff8844',
    title: 'Cross-Site Scripting',
    description: 'Malicious scripts injected into web pages',
    severity: 'Medium',
    cwe: 'CWE-79',
    recommendation: 'Sanitize and escape user input, use Content Security Policy'
  },
  'brute_force': {
    icon: Lock,
    color: '#ffaa00',
    title: 'Brute Force Attack',
    description: 'Repeated login attempts to guess credentials',
    severity: 'High',
    cwe: 'CWE-307',
    recommendation: 'Implement rate limiting, account lockout, and MFA'
  },
  'dos': {
    icon: AlertTriangle,
    color: '#ff4d4d',
    title: 'Denial of Service',
    description: 'Attempting to overwhelm server with requests',
    severity: 'Critical',
    cwe: 'CWE-400',
    recommendation: 'Use rate limiting, CDN, and DDoS protection'
  },
  'dos_flood': {
    icon: AlertTriangle,
    color: '#ff4d4d',
    title: 'DoS Flooding',
    description: 'Rapid request flooding to exhaust resources',
    severity: 'Critical',
    cwe: 'CWE-400',
    recommendation: 'Implement traffic filtering and rate limiting'
  },
  'slowloris': {
    icon: AlertTriangle,
    color: '#ff8844',
    title: 'Slowloris Attack',
    description: 'Slow HTTP attacks holding connections open',
    severity: 'Medium',
    cwe: 'CWE-400',
    recommendation: 'Configure connection timeouts, use load balancer'
  },
  'normal': {
    icon: Shield,
    color: '#00ff88',
    title: 'Normal Traffic',
    description: 'Legitimate user request',
    severity: 'None',
    cwe: 'N/A',
    recommendation: 'No action required'
  },
  'anomaly': {
    icon: AlertTriangle,
    color: '#ffaa00',
    title: 'Anomalous Traffic',
    description: 'Unusual but not necessarily malicious behavior',
    severity: 'Low',
    cwe: 'N/A',
    recommendation: 'Monitor for patterns, investigate if persistent'
  }
};

export default function AttackAlerts({ alerts }) {
  if (alerts.length === 0) {
    return (
      <div className="alerts-container empty">
        <Shield size={48} />
        <p>No attacks detected yet</p>
        <span>Alerts will appear here when attacks are identified</span>
      </div>
    );
  }

  return (
    <div className="alerts-container">
      {alerts.slice().reverse().map((alert, index) => {
        const info = ATTACK_INFO[alert.attack_type] || ATTACK_INFO.normal;
        const Icon = info.icon;
        
        return (
          <div key={index} className="alert-item" style={{ borderLeftColor: info.color }}>
            <div className="alert-header">
              <div className="alert-icon" style={{ background: `${info.color}20`, color: info.color }}>
                <Icon size={20} />
              </div>
              <div className="alert-title">
                <span className="attack-name">{info.title}</span>
                <span className="attack-ip">{alert.ip || 'Unknown IP'}</span>
              </div>
              <div className={`severity-badge ${info.severity.toLowerCase()}`}>
                {info.severity}
              </div>
            </div>
            <div className="alert-body">
              <p>{info.description}</p>
              <div className="alert-meta">
                <span className="cwe">{info.cwe}</span>
                <span className="endpoint">{alert.endpoint}</span>
                <span className="time">{new Date(alert.timestamp).toLocaleTimeString()}</span>
              </div>
            </div>
            <div className="alert-recommendation">
              <strong>Recommendation:</strong> {info.recommendation}
            </div>
          </div>
        );
      })}
    </div>
  );
}
