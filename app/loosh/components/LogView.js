export default function LogView({ openPeriod, periodEntries, onLogNew }) {
  if (!openPeriod) {
    return (
      <div style={{background:'#1a1a1a',border:'1px solid #333',borderRadius:10,padding:20}}>
        <p>There isn't an open period with events logged.</p>
        <p>If you want to see logged events for a closed period, click on History in the menu. You'll see a card for the closed period. Click on it to see the entries.</p>
      </div>
    );
  }

  return (
    <div>
      <button onClick={onLogNew} style={{background:'#c9a227',color:'#000',border:'none',padding:'12px 24px',borderRadius:8,fontWeight:600,width:'100%',marginBottom:16}}>Log New Event</button>
      {periodEntries.length === 0 ? (
        <p style={{color:'#888'}}>No entries yet.</p>
      ) : (
        <div style={{background:'#1a1a1a',border:'1px solid #333',borderRadius:10,padding:16}}>
          <h3 style={{marginTop:0}}>Entries</h3>
          {periodEntries.map(e => (
            <div key={e.id} style={{padding:'12px 0',borderBottom:'1px solid #333'}}>
              <div><strong>{e.name}</strong> <span style={{color:'#888'}}>({e.source_type})</span></div>
              <div>Emotion: {e.emotion || '—'} · Severity: {e.severity} · Recovery: {e.recovery}</div>
              <div>Calming: {e.calming_method || '—'}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}