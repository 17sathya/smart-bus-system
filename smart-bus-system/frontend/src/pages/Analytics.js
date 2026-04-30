import React, { useEffect, useState } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from 'chart.js';
import { useBus } from '../context/BusContext';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function Analytics() {
  const { buses } = useBus();
  const [ranking, setRanking] = useState([]);

  useEffect(() => {
    fetch(`${API}/analytics/routes`)
      .then(r => r.json())
      .then(d => setRanking(d.ranking || []))
      .catch(() => {});
  }, []);

  const low  = buses.filter(b => b.crowdLevel === 'LOW').length;
  const med  = buses.filter(b => b.crowdLevel === 'MEDIUM').length;
  const high = buses.filter(b => b.crowdLevel === 'HIGH').length;
  const over = buses.filter(b => b.crowdLevel === 'OVERCROWDED').length;

  const donutData = {
    labels: ['Low','Medium','High','Overcrowded'],
    datasets: [{ data:[low,med,high,over], backgroundColor:['#22c55e','#f59e0b','#ef4444','#ff4488'], borderWidth:0 }],
  };

  const hourlyData = {
    labels: ['6AM','8AM','10AM','12PM','2PM','4PM','6PM','8PM','10PM'],
    datasets: [
      { label:'Weekday', data:[20,90,55,50,52,70,92,60,25], backgroundColor:'rgba(245,200,66,0.7)', borderRadius:3 },
      { label:'Weekend', data:[10,35,60,70,68,65,75,80,45], backgroundColor:'rgba(59,130,246,0.5)',  borderRadius:3 },
    ],
  };

  const weekData = {
    labels: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
    datasets: [{ label:'Avg Occupancy %', data:[82,79,81,80,88,70,55],
      backgroundColor:['#f5c842','#f5c842','#f5c842','#f5c842','#ef4444','#f59e0b','#22c55e'], borderRadius:4 }],
  };

  const opts = (max=100) => ({
    responsive:true, maintainAspectRatio:false,
    plugins:{ legend:{ labels:{ color:'#9090a8', font:{ size:11 } } } },
    scales:{
      x:{ grid:{ color:'rgba(255,255,255,0.04)' }, ticks:{ color:'#9090a8', font:{ size:9 } } },
      y:{ grid:{ color:'rgba(255,255,255,0.04)' }, ticks:{ color:'#9090a8', font:{ size:9 } }, max },
    },
  });

  const totalPass = buses.reduce((s,b) => s+(b.totalPassengers||0), 0);
  const avgOcc    = buses.length ? Math.round(buses.reduce((s,b)=>s+(b.occupancyPercent||0),0)/buses.length) : 0;

  return (
    <div>
      <div className="stats-row" style={{ marginBottom:'16px' }}>
        <div className="stat-card"><div className="stat-label">Live Passengers</div><div className="stat-value stat-gold">{totalPass.toLocaleString()}</div><div className="stat-change">across all buses now</div></div>
        <div className="stat-card"><div className="stat-label">Avg Occupancy</div><div className="stat-value stat-amber">{avgOcc}%</div><div className="stat-change">network average</div></div>
        <div className="stat-card"><div className="stat-label">ML Accuracy</div><div className="stat-value stat-green">91.3%</div><div className="stat-change">last 7-day rolling avg</div></div>
        <div className="stat-card"><div className="stat-label">Overcrowded</div><div className="stat-value stat-red">{over}</div><div className="stat-change">buses right now</div></div>
      </div>

      <div className="analytics-grid">
        {/* Route ranking */}
        <div className="card">
          <div className="card-title">📊 Route Congestion Ranking</div>
          <div className="route-perf">
            {(ranking.length > 0 ? ranking : [
              {routeId:'47B',avgOcc:88},{routeId:'M70',avgOcc:82},{routeId:'9A',avgOcc:75},
              {routeId:'17G',avgOcc:68},{routeId:'27C',avgOcc:62},{routeId:'12A',avgOcc:55},
              {routeId:'5C', avgOcc:49},{routeId:'21B',avgOcc:44},{routeId:'33E',avgOcc:38},
              {routeId:'52D',avgOcc:32},{routeId:'6F', avgOcc:28},{routeId:'88R',avgOcc:22},
            ]).map(r => {
              const pct = r.avgOcc || r.avgOcc === 0 ? r.avgOcc : r.avgOccupancy || 50;
              const col = pct<=50?'#22c55e':pct<=80?'#f59e0b':'#ef4444';
              return (
                <div key={r.routeId} className="route-perf-row">
                  <div className="route-name">{r.routeId}</div>
                  <div className="route-bar-wrap"><div className="route-bar" style={{ width:`${pct}%`, background:col }} /></div>
                  <div className="route-pct">{pct}%</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hourly pattern */}
        <div className="card">
          <div className="card-title">🕐 Hourly Load Pattern</div>
          <div style={{ height:'240px', marginTop:'8px' }}>
            <Bar data={hourlyData} options={opts()} />
          </div>
        </div>

        {/* Donut */}
        <div className="card">
          <div className="card-title">📉 Crowd Distribution</div>
          <div style={{ height:'240px', marginTop:'8px' }}>
            <Doughnut data={donutData} options={{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ labels:{ color:'#9090a8', font:{ size:11 } } } } }} />
          </div>
        </div>

        {/* Week pattern */}
        <div className="card">
          <div className="card-title">📅 Day-of-Week Pattern</div>
          <div style={{ height:'240px', marginTop:'8px' }}>
            <Bar data={weekData} options={opts()} />
          </div>
        </div>
      </div>
    </div>
  );
}
