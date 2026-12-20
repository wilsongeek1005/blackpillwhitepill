export default function DevTools({ onSeed, onLock, onClear, onSignOut, message }) {
  return (
    <div style={{position:'fixed',bottom:0,left:0,right:0,background:'#1a1a1a',borderTop:'1px solid #333',padding:'10px 16px',display:'flex',gap:8,flexWrap:'wrap',zIndex:100}}>
      <strong>Dev Tools:</strong>
      <button onClick={onSeed} style={{background:'transparent',color:'#e8e8e8',border:'1px solid #333',padding:'6px 12px',borderRadius:6}}>Seed sample</button>
      <button onClick={onLock} style={{background:'transparent',color:'#e8e8e8',border:'1px solid #333',padding:'6px 12px',borderRadius:6}}>Force-lock period</button>
      <button onClick={onClear} style={{background:'transparent',color:'#c44',border:'1px solid #333',padding:'6px 12px',borderRadius:6}}>Clear all</button>
      <button onClick={onSignOut} style={{background:'transparent',color:'#e8e8e8',border:'1px solid #333',padding:'6px 12px',borderRadius:6}}>Sign out</button>
      {message && <span style={{color:'#c9a227',marginLeft:8}}>{message}</span>}
    </div>
  );
}