import React, { useState } from 'react';
import { useBus } from '../context/BusContext';
import BusCard from '../components/BusCard';

export default function AllBuses() {
  const { buses } = useBus();
  const [filter, setFilter] = useState('ALL');
  const [query,  setQuery]  = useState('');

  const filtered = buses.filter(b => {
    if (filter !== 'ALL' && b.crowdLevel !== filter) return false;
    if (query && !b.busId?.toLowerCase().includes(query) &&
        !b.routeName?.toLowerCase().includes(query)) return false;
    return true;
  });

  return (
    <div className="card">
      <div className="card-title">🚌 All Buses — Full Network</div>
      <div className="filter-bar">
        {['ALL','LOW','MEDIUM','HIGH','OVERCROWDED'].map(f => (
          <button
            key={f}
            className={`filter-btn${filter===f ? ` active-${f.toLowerCase()==='all'?'all':f}` : ''}`}
            onClick={() => setFilter(f)}
          >
            {f==='ALL'?'All':f==='LOW'?'🟢 Low':f==='MEDIUM'?'🟡 Medium':f==='HIGH'?'🔴 High':'🚫 Over'}
          </button>
        ))}
        <input
          className="search-input"
          placeholder="Search bus or route..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          style={{ maxWidth:'200px' }}
        />
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:'8px', maxHeight:'600px', overflowY:'auto' }}>
        {filtered.map(b => <BusCard key={b.busId} bus={b} />)}
        {filtered.length === 0 && (
          <div style={{ gridColumn:'span 2', textAlign:'center', padding:'40px', color:'var(--text3)' }}>
            No buses match your filter
          </div>
        )}
      </div>
    </div>
  );
}
