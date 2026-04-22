import { Shield, AlertTriangle, CheckCircle } from 'lucide-react';

export default function LiveTraffic({ requests }) {
  if (requests.length === 0) {
    return (
      <div className="traffic-container empty">
        <Shield size={48} />
        <p>Waiting for traffic...</p>
        <span>Requests will appear here in real-time</span>
      </div>
    );
  }

  return (
    <div className="traffic-container">
      <div className="traffic-header">
        <span>Method</span>
        <span>Endpoint</span>
        <span>Payload</span>
        <span>Status</span>
        <span>Type</span>
      </div>
      <div className="traffic-list">
        {requests.slice().reverse().slice(0, 20).map((req, index) => (
          <div 
            key={index} 
            className={`traffic-item ${req.label === 'attack' ? 'attack' : 'normal'}`}
          >
            <span className="method">{req.method}</span>
            <span className="endpoint">{req.endpoint}</span>
            <span className="payload-length">{req.payload_length} bytes</span>
            <span className="status">
              {req.label === 'attack' ? (
                <AlertTriangle size={16} color="#ff4d4d" />
              ) : (
                <CheckCircle size={16} color="#00ff88" />
              )}
            </span>
            <span className={`type-badge ${req.label}`}>
              {req.label.toUpperCase()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
