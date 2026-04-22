import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const COLORS = {
  'sql_injection': '#ff4d4d',
  'xss': '#ff8844',
  'brute_force': '#ffaa00',
  'dos_flood': '#ff4d4d',
  'slowloris': '#ff6644',
  'normal': '#00ff88'
};

export default function AttackChart() {
  const [data, setData] = useState([{ name: 'Loading', value: 1 }]);

  useEffect(() => {
    const fetchData = () => {
      fetch('http://localhost:3000/api/stats')
        .then(res => res.json())
        .then(stats => {
          const attackData = Object.entries(stats.attackTypes || {})
            .map(([name, value]) => ({
              name: name.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
              value,
              color: COLORS[name] || '#888'
            }));
          
          if (attackData.length === 0) {
            attackData.push({ name: 'No Attacks', value: 1, color: '#333' });
          }
          
          setData(attackData);
        })
        .catch(err => console.error('Failed to fetch stats:', err));
    };

    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="attack-chart-card">
      <h2>Attack Distribution</h2>
      <div className="chart-container">
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={2}
              dataKey="value"
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              labelLine={false}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{ 
                background: '#1a1a2e', 
                border: '1px solid #333',
                borderRadius: '8px'
              }}
            />
            <Legend 
              verticalAlign="bottom" 
              height={36}
              wrapperStyle={{ color: '#888' }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
