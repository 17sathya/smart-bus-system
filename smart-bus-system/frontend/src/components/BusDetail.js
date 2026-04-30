import React from 'react';

const LEVEL_COLOR = {
  LOW: 'var(--green)', MEDIUM: 'var(--amber)',
  HIGH: 'var(--red)',  OVERCROWDED: '#ff4488',
};

export default function BusDetail({ bus }) {
  if (!bus) return (
    <div style={{ textAlign:'center', padding:'40px 20px', color:'var(--text3)', fontSize:'13px' }}>
      Select a bus from the list to view details
    </div>
  );

  const {
    busId, routeName, crowdLevel, occupancyPercent,
    totalPassengers, seatedCount, standingCount,
    seatCapacity, standingCapacity, comfortScore,
  } = bus;

  const pctColor = LEVEL_COLOR[crowdLevel];
  const total    = (seatCapacity || 60) + (standingCapacity || 40);

  const suggestion =
    crowdLevel === 'LOW'
      ? 'Great time to travel! Comfortable seats available.'
      : crowdLevel === 'MEDIUM'
      ? `Manageable crowd. Consider waiting a few minutes for better comfort.`
      : `Avoid this bus — very crowded. Wait for the next bus for a comfortable ride.`;

  return (
    <div className="bus-detail">
      <div className="detail-header">
        <div>
          <div className="detail-bus-id">{busId}</div>
          <div className="detail-route">{routeName}</div>
        </div>
        <div className={`crowd-badge crowd-${crowdLevel}`} style={{ fontSize:'13px', padding:'5px 12px' }}>
          {crowdLevel}
        </div>
      </div>

      <div className="occupancy-circle">
        <div className="big-percent" style={{ color: pctColor }}>{occupancyPercent}%</div>
        <div className="big-label">Occupancy — {totalPassengers} / {total} passengers</div>
      </div>

      <div className="seat-breakdown">
        <div className="seat-box">
          <div className="seat-box-val" style={{ color:'var(--blue)' }}>{seatedCount}</div>
          <div className="seat-box-lbl">Seated</div>
        </div>
        <div className="seat-box">
          <div className="seat-box-val" style={{ color:'var(--amber)' }}>{standingCount}</div>
          <div className="seat-box-lbl">Standing</div>
        </div>
        <div className="seat-box">
          <div className="seat-box-val" style={{ color:'var(--text2)' }}>{seatCapacity}</div>
          <div className="seat-box-lbl">Seat Cap.</div>
        </div>
        <div className="seat-box">
          <div className="seat-box-val" style={{ color:'var(--text2)' }}>{total}</div>
          <div className="seat-box-lbl">Total Cap.</div>
        </div>
      </div>

      <div className="suggestion-box">
        <div className="suggestion-title">💡 AI SUGGESTION</div>
        <div className="suggestion-text">{suggestion}</div>
      </div>

      <div>
        <div style={{ fontSize:'11px', color:'var(--text2)', fontFamily:'var(--mono)', marginBottom:'6px' }}>
          COMFORT SCORE
        </div>
        <div style={{ fontSize:'24px', color:'var(--gold)' }}>
          {'★'.repeat(comfortScore)}{'☆'.repeat(5 - comfortScore)}
          <span style={{ fontSize:'13px', color:'var(--text2)', marginLeft:'8px' }}>{comfortScore}/5</span>
        </div>
      </div>
    </div>
  );
}
