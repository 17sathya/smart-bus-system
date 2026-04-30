import React, { useState, useEffect } from 'react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

const API = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ROUTES = [
  { id:'47B', name:'47B – Tambaram to Broadway' },
  { id:'27C', name:'27C – Guindy to Koyambedu' },
  { id:'M70', name:'M70 – Marina to Central' },
  { id:'12A', name:'12A – Adyar to T Nagar' },
  { id:'5C',  name:'5C – Velachery to Vadapalani' },
];

const ALT_ROUTES = [
  { route:'27C', desc:'Guindy → Koyambedu', pct:42, time:'+8 min',  via:'Guindy' },
  { route:'M70', desc:'Marina → Central',   pct:58, time:'Same',    via:'Marina' },
  { route:'21B', desc:'Porur → Broadway',   pct:35, time:'+15 min', via:'Porur' },
];

export default function Predictions() {
  const [routeId,    setRouteId]    = useState('47B');
  const [horizon,    setHorizon]    = useState(15);
  const [prediction, setPrediction] = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [hourlyData, setHourlyData] = useState([]);

  useEffect(() => { fetchPrediction(); }, [routeId, horizon]);
  useEffect(() => { fetchHourly();     }, [routeId]);

  async function fetchPrediction() {
    setLoading(true);
    try {
      const res  = await fetch(`${API}/predictions/${routeId}?horizon=${horizon}`);
      const data = await res.json();
      setPrediction(data);
    } catch {
      // fallback
      const occ   = Math.max(10, 85 - horizon * 0.8 + Math.random() * 10);
      const level = occ <= 50 ? 'LOW' : occ <= 80 ? 'MEDIUM' : 'HIGH';
      setPrediction({ predictedOccupancy: Math.round(occ), crowdLevel: level, confidence: 0.82 });
    } finally {
      setLoading(false);
    }
  }

  async function fetchHourly() {
    try {
      const res  = await fetch(`${API}/analytics/hourly/${routeId}`);
      const data = await res.json();
      setHourlyData(data.hourly || []);
    } catch {
      setHourlyData([]);
    }
  }

  const hours   = Array.from({ length: 18 }, (_, i) => `${i + 5}`);
  const occData = hourlyData.length > 0
    ? hours.map(h => {
        const found = hourlyData.find(d => d._id === parseInt(h));
        return found ? Math.round(found.avgOccupancy) : null;
      })
    : [15,30,65,92,88,55,48,50,52,49,58,70,85,95,90,65,40,20];

  const barColors = (occData).map(v =>
    v === null ? '#3a3a4f' : v <= 50 ? '#22c55e' : v <= 80 ? '#f59e0b' : '#ef4444'
  );

  const chartData = {
    labels: hours,
    datasets: [{ label: 'Occupancy %', data: occData, backgroundColor: barColors, borderRadius: 3 }],
  };
  const chartOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color:'rgba(255,255,255,0.04)' }, ticks: { color:'#9090a8', font:{ size:9 } } },
      y: { grid: { color:'rgba(255,255,255,0.04)' }, ticks: { color:'#9090a8', font:{ size:9 } }, max: 100 },
    },
  };

  const level   = prediction?.crowdLevel || 'MEDIUM';
  const pct     = prediction?.predictedOccupancy || 64;
  const conf    = prediction ? Math.round((prediction.confidence || 0.85) * 100) : 85;
  const pctColor= level==='LOW'?'var(--green)':level==='MEDIUM'?'var(--amber)':'var(--red)';
  const suggestion =
    level==='LOW'   ? 'Great time to travel! Comfortable journey expected.' :
    level==='MEDIUM'? `Manageable crowd. Consider waiting ${horizon} more mins for better comfort.` :
    `Heavy crowd expected. Best time: +30 mins when predicted to be much less crowded.`;

  return (
    <div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'16px', marginBottom:'16px' }}>

        {/* Prediction panel */}
        <div className="card">
          <div className="card-title">🔮 Route Prediction</div>
          <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>

            <div>
              <label style={{ fontSize:'11px', color:'var(--text2)', display:'block', marginBottom:'4px' }}>Select Route</label>
              <select
                value={routeId}
                onChange={e => setRouteId(e.target.value)}
                style={{ width:'100%', background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:'6px', padding:'7px', color:'var(--text)', fontFamily:'var(--font)', fontSize:'13px' }}
              >
                {ROUTES.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>

            <div>
              <label style={{ fontSize:'11px', color:'var(--text2)', display:'block', marginBottom:'4px' }}>Travel Time</label>
              <select
                value={horizon}
                onChange={e => setHorizon(parseInt(e.target.value))}
                style={{ width:'100%', background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:'6px', padding:'7px', color:'var(--text)', fontFamily:'var(--font)', fontSize:'13px' }}
              >
                <option value={0}>Now</option>
                <option value={15}>+15 minutes</option>
                <option value={30}>+30 minutes</option>
                <option value={45}>+45 minutes</option>
                <option value={60}>+1 hour</option>
              </select>
            </div>

            <div style={{ background:'var(--bg3)', borderRadius:'8px', padding:'14px', border:'1px solid var(--border)' }}>
              <div style={{ fontSize:'11px', color:'var(--text2)', marginBottom:'8px', fontFamily:'var(--mono)' }}>
                {loading ? 'FETCHING PREDICTION...' : 'PREDICTION RESULT'}
              </div>
              {!loading && (
                <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                  <div className={`crowd-badge crowd-${level}`} style={{ fontSize:'14px', padding:'6px 14px' }}>{level}</div>
                  <div>
                    <div style={{ fontSize:'22px', fontWeight:'700', fontFamily:'var(--mono)', color: pctColor }}>{pct}%</div>
                    <div style={{ fontSize:'11px', color:'var(--text2)' }}>occupancy · {conf}% confidence</div>
                  </div>
                </div>
              )}
            </div>

            <div className="suggestion-box">
              <div className="suggestion-title">💡 AI SUGGESTION</div>
              <div className="suggestion-text">{suggestion}</div>
            </div>

          </div>
        </div>

        {/* Best time chart */}
        <div className="card">
          <div className="card-title">⏰ Best Times to Travel — Hourly</div>
          <div style={{ height:'260px', marginTop:'8px' }}>
            <Bar data={chartData} options={chartOpts} />
          </div>
          <div style={{ fontSize:'11px', color:'var(--text3)', marginTop:'8px' }}>
            🟢 Low &nbsp; 🟡 Medium &nbsp; 🔴 High crowd — travel during green windows
          </div>
        </div>
      </div>

      {/* Alternative routes */}
      <div className="card">
        <div className="card-title">🔁 Alternative Routes</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'10px' }}>
          {ALT_ROUTES.map(a => {
            const lvl = a.pct<=50?'LOW':a.pct<=80?'MEDIUM':'HIGH';
            const col = lvl==='LOW'?'var(--green)':lvl==='MEDIUM'?'var(--amber)':'var(--red)';
            return (
              <div key={a.route} className="card" style={{ background:'var(--bg3)' }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'start', marginBottom:'8px' }}>
                  <div style={{ fontFamily:'var(--mono)', fontSize:'15px', fontWeight:'600', color:'var(--gold)' }}>{a.route}</div>
                  <div className={`crowd-badge crowd-${lvl}`} style={{ fontSize:'11px' }}>{lvl}</div>
                </div>
                <div style={{ fontSize:'12px', color:'var(--text2)', marginBottom:'6px' }}>{a.desc}</div>
                <div style={{ fontSize:'20px', fontWeight:'700', fontFamily:'var(--mono)', color: col }}>{a.pct}%</div>
                <div style={{ fontSize:'11px', color:'var(--text2)', marginTop:'4px' }}>via {a.via} · {a.time}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
