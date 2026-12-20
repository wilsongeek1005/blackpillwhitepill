export default function HistoryView({
  periods,
  sources,
  historyExpandedId,
  setHistoryExpandedId,
  onViewReport
}) {
  return (
    <div>
      <h2>History</h2>
      {periods.length === 0 ? (
        <p style={{color:'#888'}}>No periods yet.</p>
      ) : (
        periods.map(p => {
          const entries = sources.filter(s => s.period_id === p.id && s.severity);
          const expanded = historyExpandedId === p.id;
          const isOpen = p.is_locked !== true;
          return (
            <div key={p.id} style={{background:'#1a1a1a',border:'1px solid #333',borderRadius:10,padding:16,marginBottom:12}}>
              <strong>{isOpen ? 'Started' : 'Ended'} {p.end_date || p.start_date}</strong> · {isOpen ? 'In progress' : 'Completed'}
              <div style={{marginTop:10,display:'flex',gap:8}}>
                <button onClick={() => setHistoryExpandedId(expanded ? null : p.id)} style={{background:'transparent',color:'#e8e8e8',border:'1px solid #333',padding:'6px 12px',borderRadius:6}}>View Entries</button>
                {!isOpen && (
                  <button onClick={() => onViewReport(p.id)} style={{background:'transparent',color:'#e8e8e8',border:'1px solid #333',padding:'6px 12px',borderRadius:6}}>View Report</button>
                )}
              </div>
              {expanded && (
                <div style={{marginTop:12,paddingTop:12,borderTop:'1px solid #333'}}>
                  {entries.length === 0 ? (
                    <p style={{color:'#888'}}>No entries.</p>
                  ) : (
                    entries.map(e => (
                      <div key={e.id} style={{padding:'8px 0',borderBottom:'1px solid #333'}}>
                        <div><strong>{e.name}</strong> ({e.source_type})</div>
                        <div>Emotion: {e.emotion || '—'} · Sev {e.severity} · Rec {e.recovery} · Calming: {e.calming_method || '—'}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}