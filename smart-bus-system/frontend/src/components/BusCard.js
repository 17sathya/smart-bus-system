import React from 'react';

const LEVEL_COLOR = {
  LOW:         'var(--green)',
  MEDIUM:      'var(--amber)',
  HIGH:        'var(--red)',
  OVERCROWDED: '#ff4488',
};

const FILL_CLASS = {
  LOW:         'fill-low',
  MEDIUM:      'fill-medium',
  HIGH:        'fill-high',
  OVERCROWDED: 'fill-over',
};

export default function BusCard({ bus, selected, onClick }) {
  const { busId, routeName, crowdLevel, occupancyPercent,
          totalPassengers, etaMinutes, comfortScore } = bus;

  const stars = '★'.repeat(comfortScore || 1) + '☆'.repeat(5 - (comfortScore || 1));

  return (
    <div
      className={`bus-item${selected ? ' selected' : ''}`}
      onClick={() => onClick?.(bus)}
    >
      <div className="bus-header">
        <div>
          <div className="bus-id">{busId}</div>
          <div className="bus-route">{routeName}</div>
        </div>
        <div className={`crowd-badge crowd-${crowdLevel}`}>{crowdLevel}</div>
      </div>

      <div className="bus-metrics">
        <div className="bus-metric">
          <div className="bus-metric-val" style={{ color: LEVEL_COLOR[crowdLevel] }}>
            {occupancyPercent}%
          </div>
          <div className="bus-metric-lbl">Occupancy</div>
        </div>
        <div className="bus-metric">
          <div className="bus-metric-val">{totalPassengers}</div>
          <div className="bus-metric-lbl">Passengers</div>
        </div>
        <div className="bus-metric">
          <div className="bus-metric-val">{etaMinutes}m</div>
          <div className="bus-metric-lbl">ETA</div>
        </div>
      </div>

      <div className="progress-bar">
        <div
          className={`progress-fill ${FILL_CLASS[crowdLevel]}`}
          style={{ width: `${Math.min(occupancyPercent, 100)}%` }}
        />
      </div>

      <div className="eta-row">
        <div className="eta">Arrives in {etaMinutes} mins</div>
        <div className="comfort-stars">{stars}</div>
      </div>
    </div>
  );
}
