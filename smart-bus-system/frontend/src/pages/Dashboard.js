import React, { useState, useEffect } from 'react';
import { useBus } from '../context/BusContext';
import BusCard   from '../components/BusCard';
import BusDetail from '../components/BusDetail';
import { Line }  from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, Filler, Tooltip,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export default function Dashboard() {
  const { buses } = useBus();
  const [selected, setSelected] = useState(null);
  const [filter,   setFilter]   = useState('ALL');
  const [query,    setQuery]     = useState('');
  const [summary,  setSummary]   = useState({});

  useEffect(() => {
    fetch(`${API}/analytics/summary`)
      .then(r => r.json())
      .then(setSummary)
      .catch(() => {});
  }, [buses]);

  useEffect(() => {
    if (!selected && buses.length > 0) setSelected(buses[0]);
  }, [buses]);

  const filtered = buses.filter(b => {
    if (filter !== 'ALL' && b.crowdLevel !== filter) return false;
    if (query && !b.busId?.toLowerCase().includes(query) &&
        !b.routeName?.toLowerCase().includes(query)) return false;
    return true;
  });

  const overcrowded = buses.filter(b => b.crowdLevel === 'HIGH' || b.crowdLevel === 'OVERCROWDED').length;
  const avgComfort  = buses.length
    ? (buses.reduce((s, b) => s + (b.comfortScore || 3), 0) / buses.length).toFixed(1)
    : '--';

  const chartData = {
    labels: ['6AM','7AM','8AM','9AM','10AM','11AM','12PM','1PM','2PM','3PM','4PM','5PM'],
    datasets: [{
      label: 'Passengers',
      data:  [820,2100,4800,4200,2100,1800,2000,1900,2100,2400,3100,4600],
      borderColor: '#f5c842',
      backgroundColor: 'rgba(245,200,66,0.08)',
      borderWidth: 2, tension: 0.4, fill: true,
      pointBackgroundColor: '#f5c842', pointRadius: 3,
    }],
  };
  const chartOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color:'rgba(255,255,255,0.05)' }, ticks: { color:'#9090a8', font:{ size:10 } } },
      y: { grid: { color:'rgba(255,255,255,0.05)' }, ticks: { color:'#9090a8', font:{ size:10 } } },
    },
  };

  return (
    <div>
      {/* Stats */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-label">Active Buses</div>
          <div className="stat-value stat-gold">{buses.length || '--'}</div>
          <div className="stat-change">across Chennai network</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Passengers</div>
          <div className="stat-value stat-green">
            {buses.reduce((s,b) => s + (b.totalPassengers||0), 0).toLocaleString()}
          </div>
          <div className="stat-change">live count right now</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Overcrowded</div>
          <div className="stat-value stat-red">{overcrowded}</div>
          <div className="stat-change">buses above 80% capacity</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Avg Comfort</div>
          <div className="stat-value stat-amber">{avgComfort}</div>
          <div className="stat-change">out of 5.0</div>
        </div>
      </div>

      {/* Bus list + detail */}
      <div className="two-col">
        <div className="card">
          <div className="card-title">
            🚌 Live Bus Feed
            <span style={{ marginLeft:'auto', fontSize:'10px', color:'var(--text3)' }}>updates every 5s</span>
          </div>
          <div className="filter-bar">
            {['ALL','LOW','MEDIUM','HIGH'].map(f => (
              <button
                key={f}
                className={`filter-btn${filter === f ? ` active-${f.toLowerCase()}` : ''}`}
                onClick={() => setFilter(f)}
              >{f === 'ALL' ? 'All' : f === 'LOW' ? '🟢 Low' : f === 'MEDIUM' ? '🟡 Medium' : '🔴 High'}</button>
            ))}
            <input
              className="search-input"
              placeholder="Search route..."
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>
          <div className="bus-list">
            {filtered.map(b => (
              <BusCard
                key={b.busId}
                bus={b}
                selected={selected?.busId === b.busId}
                onClick={setSelected}
              />
            ))}
            {filtered.length === 0 && (
              <div style={{ textAlign:'center', padding:'30px', color:'var(--text3)' }}>
                No buses match your filter
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-title">📊 Bus Detail</div>
          <BusDetail bus={selected} />
        </div>
      </div>

      {/* Passenger chart */}
      <div className="card full-width-card">
        <div className="card-title">📈 Passenger Load — Last 12 Hours</div>
        <div style={{ height:'200px', marginTop:'8px' }}>
          <Line data={chartData} options={chartOpts} />
        </div>
      </div>
    </div>
  );
}
