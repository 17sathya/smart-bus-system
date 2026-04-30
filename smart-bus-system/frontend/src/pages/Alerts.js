import React from 'react';
import { useBus } from '../context/BusContext';

export default function Alerts() {
  const { notifications } = useBus();

  return (
    <div className="card">
      <div className="card-title">🔔 Live Notifications & Alerts</div>
      <div className="notif-list">
        {notifications.length === 0 && (
          <div style={{ color:'var(--text3)', fontSize:'13px', textAlign:'center', padding:'30px' }}>
            No alerts yet — they appear here in real-time via WebSocket
          </div>
        )}
        {notifications.map((n, i) => (
          <div key={i} className={`notif-item ${n.type}`}>
            <div className="notif-text">{n.message || n.text}</div>
            <div className="notif-time">
              {n.timestamp ? new Date(n.timestamp).toLocaleTimeString('en-IN') : '--'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
