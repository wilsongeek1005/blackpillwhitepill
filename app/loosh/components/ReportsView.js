import { getLoadInterpretation } from '../lib/recommendations';

export default function ReportsView({
  selectedReportId,
  lockedPeriods,
  selectedPeriod,
  reportSources,
  calmingRanked,
  onSelectReport,
  onBack,
  onOpenRec
}) {
  if (!selectedReportId) {
    return (
      <div>
        <h2>Reports</h2>
        {lockedPeriods.length === 0 ? (
          <p style={{color:'#888'}}>No completed periods yet.</p>
        ) : (
          lockedPeriods.map(p => (
            <div key={p.id} onClick={() => onSelectReport(p.id)} style={{background:'#1a1a1a',border:'1px solid #333',borderRadius:10,padding:16,marginBottom:12,cursor:'pointer'}}>
              <strong>Report ending {p.end_date || '—'}</strong>
              <div style={{color:'#888',marginTop:4}}>Click to view</div>
            </div>
          ))
        )}
      </div>
    );
  }

  if (!selectedPeriod) return null;

  return (
    <div>
      <button onClick={onBack} style={{background:'transparent',color:'#e8e8e8',border:'1px solid #333',padding:'6px 12px',borderRadius:6,marginBottom:16}}>← All Reports</button>
      <h2>Report ending {selectedPeriod.end_date}</h2>
      <div style={{background:'#1a1a1a',border:'1px solid #333',borderRadius:10,padding:16,marginBottom:16}}>
        <h3 style={{marginTop:0}}>Source Ranking</h3>
        {reportSources.length === 0 ? (
          <p style={{color:'#888'}}>No sources.</p>
        ) : (
          reportSources.map((s, i) => (
            <div key={s.id} style={{padding:'12px 0',borderBottom:'1px solid #333'}}>
              <span style={{color:'#c9a227',fontWeight:600}}>#{i + 1}</span> {s.name} <span style={{color:'#888'}}>({s.source_type})</span>
              <div style={{color:'#888'}}>Source Cost: {Math.round(s.severity * s.recovery)}</div>
              <button onClick={() => onOpenRec(s)} style={{background:'transparent',color:'#e8e8e8',border:'1px solid #333',padding:'4px 10px',borderRadius:6,marginTop:6,fontSize:'0.85rem'}}>Recommendations</button>
            </div>
          ))
        )}
      </div>
      <div style={{background:'#1a1a1a',border:'1px solid #333',borderRadius:10,padding:16,marginBottom:16}}>
        <h3 style={{marginTop:0}}>Calming-Method Ranking</h3>
        {calmingRanked.length === 0 ? (
          <p style={{color:'#888'}}>None.</p>
        ) : (
          calmingRanked.map(([name, count], i) => (
            <div key={name} style={{padding:'8px 0'}}>
              <span style={{color:'#c9a227',fontWeight:600}}>#{i + 1}</span> {name} ({count})
            </div>
          ))
        )}
      </div>
      <div style={{background:'#1a1a1a',border:'1px solid #333',borderRadius:10,padding:16}}>
        <h3 style={{marginTop:0}}>Overall Load</h3>
        <div style={{fontSize:'1.4rem'}}>{selectedPeriod.overall_load?.toFixed(1) ?? '—'}</div>
        <p style={{marginTop:12}}>{getLoadInterpretation(selectedPeriod.overall_load || 0)}</p>
        <p>Changes to the top sources of loosh often bring the load down substantially. When that is not enough, direct work on the nervous system is needed, sometimes with professional support.</p>
      </div>
    </div>
  );
}