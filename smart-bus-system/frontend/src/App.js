import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Dashboard   from './pages/Dashboard';
import AllBuses    from './pages/AllBuses';
import Predictions from './pages/Predictions';
import Analytics   from './pages/Analytics';
import Alerts      from './pages/Alerts';
import { BusContext } from './context/BusContext';
import './App.css';

const WS_URL = process.env.REACT_APP_WS_URL || 'ws://localhost:5000';

export default function App() {
  const [buses,         setBuses]         = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [connected,     setConnected]     = useState(false);

  // ── WebSocket — real-time updates ──────────────────────
  useEffect(() => {
    const ws = new WebSocket(WS_URL);

    ws.onopen  = () => { setConnected(true);  console.log('[WS] Connected'); };
    ws.onclose = () => { setConnected(false); console.log('[WS] Disconnected'); };

    ws.onmessage = (e) => {
      const { event, data } = JSON.parse(e.data);
      if (event === 'bus-update') {
        setBuses(prev => {
          const idx = prev.findIndex(b => b.busId === data.busId);
          if (idx >= 0) { const next = [...prev]; next[idx] = data; return next; }
          return [...prev, data];
        });
      }
      if (event === 'notification') {
        setNotifications(prev => [data, ...prev].slice(0, 50));
      }
    };

    return () => ws.close();
  }, []);

  // ── Initial HTTP fetch ─────────────────────────────────
  useEffect(() => {
    fetch(`${process.env.REACT_APP_API_URL}/buses`)
      .then(r => r.json())
      .then(d => setBuses(d.buses || []))
      .catch(console.error);

    fetch(`${process.env.REACT_APP_API_URL}/alerts`)
      .then(r => r.json())
      .then(d => setNotifications(d.alerts || []))
      .catch(console.error);
  }, []);

  const alertCount = notifications.filter(n => n.type === 'danger' || n.type === 'warning').length;

  return (
    <BusContext.Provider value={{ buses, notifications, connected }}>
      <BrowserRouter>
        <div className="app">

          {/* ── Header ── */}
          <header className="header">
            <div className="logo">
              <div className="logo-icon">🚌</div>
              <div>
                <div className="logo-text">SmartBus Chennai</div>
                <div className="logo-sub">Crowd Prediction System v2.0</div>
              </div>
            </div>
            <div className="header-right">
              <div className={`live-badge ${connected ? 'connected' : 'disconnected'}`}>
                <div className="live-dot"></div>
                {connected ? 'LIVE' : 'OFFLINE'}
              </div>
              <div className="clock">{new Date().toLocaleTimeString('en-IN', { hour12: false })}</div>
            </div>
          </header>

          {/* ── Nav ── */}
          <nav className="nav-tabs">
            <NavLink to="/"           className={({isActive}) => isActive ? 'nav-tab active' : 'nav-tab'} end>Dashboard</NavLink>
            <NavLink to="/buses"      className={({isActive}) => isActive ? 'nav-tab active' : 'nav-tab'}>All Buses</NavLink>
            <NavLink to="/predictions"className={({isActive}) => isActive ? 'nav-tab active' : 'nav-tab'}>Predictions</NavLink>
            <NavLink to="/analytics"  className={({isActive}) => isActive ? 'nav-tab active' : 'nav-tab'}>Analytics</NavLink>
            <NavLink to="/alerts"     className={({isActive}) => isActive ? 'nav-tab active' : 'nav-tab'}>
              Alerts {alertCount > 0 && <span className="alert-badge">{alertCount}</span>}
            </NavLink>
          </nav>

          {/* ── Pages ── */}
          <main className="main">
            <Routes>
              <Route path="/"            element={<Dashboard />} />
              <Route path="/buses"       element={<AllBuses />} />
              <Route path="/predictions" element={<Predictions />} />
              <Route path="/analytics"   element={<Analytics />} />
              <Route path="/alerts"      element={<Alerts />} />
            </Routes>
          </main>

        </div>
      </BrowserRouter>
    </BusContext.Provider>
  );
}
