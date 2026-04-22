import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Metrics() {
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        console.log('Fetching metrics...');
        // Use relative path to go through Vite proxy
        const response = await fetch('/api/metrics');
        console.log('Response status:', response.status);
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Metrics data:', data);
        
        if (data && (data.metrics || data.model_name)) {
          setMetrics(data);
        } else {
          setError('No metrics data found');
        }
      } catch (err) {
        console.error('Error fetching metrics:', err);
        setError(err.message);
      }
    };
    
    fetchMetrics();
  }, []);

  if (error) {
    return (
      <div className="metrics-card">
        <h2>Model Performance</h2>
        <div className="loading">Error: {error}</div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="metrics-card">
        <h2>Model Performance</h2>
        <div className="loading">Loading metrics...</div>
      </div>
    );
  }

  const metricsData = metrics.metrics || {};
  
  const chartData = Object.entries(metricsData).map(([name, data]) => ({
    name: name.length > 10 ? name.substring(0, 10) + '...' : name,
    accuracy: Math.round((data.accuracy || 0) * 100),
    precision: Math.round((data.precision || 0) * 100),
    recall: Math.round((data.recall || 0) * 100),
    f1: Math.round((data.f1 || 0) * 100)
  }));

  return (
    <div className="metrics-card">
      <h2>Model Performance</h2>
      <p className="model-name">Best Model: {metrics.model_name || 'N/A'}</p>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
            <XAxis dataKey="name" stroke="#888" tick={{ fill: '#888', fontSize: 11 }} />
            <YAxis stroke="#888" tick={{ fill: '#888', fontSize: 11 }} domain={[0, 100]} />
            <Tooltip contentStyle={{ background: '#1a1a2e', border: '1px solid #333', borderRadius: '8px' }} />
            <Bar dataKey="accuracy" fill="#00d4ff" name="Accuracy" radius={[4, 4, 0, 0]} />
            <Bar dataKey="precision" fill="#00ff88" name="Precision" radius={[4, 4, 0, 0]} />
            <Bar dataKey="recall" fill="#ffaa00" name="Recall" radius={[4, 4, 0, 0]} />
            <Bar dataKey="f1" fill="#ff4d4d" name="F1" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
