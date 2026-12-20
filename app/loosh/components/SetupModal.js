const defaultCalming = ['Nothing','Meditate','Talk to someone','Walk / ground','Doom scroll','Drink alcohol','Retail therapy','Prescription drugs','Overwork','Other'];

export default function SetupModal({
  setupPeople, setSetupPeople,
  setupPlaces, setSetupPlaces,
  setupInfo, setSetupInfo,
  setupEvents, setSetupEvents,
  setupCalm, setSetupCalm,
  onFinish, onCancel
}) {
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.75)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200}}>
      <div style={{background:'#1a1a1a',border:'1px solid #333',borderRadius:12,padding:24,width:'90%',maxWidth:480,maxHeight:'90vh',overflowY:'auto'}}>
        <h3>Setup</h3>
        <p style={{color:'#888',fontSize:'0.9rem'}}>All fields are optional.</p>
        <label>People</label>
        <textarea value={setupPeople} onChange={e=>setSetupPeople(e.target.value)} rows={2} style={{width:'100%',padding:10,background:'#111',border:'1px solid #333',color:'#e8e8e8'}} />
        <label>Places</label>
        <textarea value={setupPlaces} onChange={e=>setSetupPlaces(e.target.value)} rows={2} style={{width:'100%',padding:10,background:'#111',border:'1px solid #333',color:'#e8e8e8'}} />
        <label>Information</label>
        <textarea value={setupInfo} onChange={e=>setSetupInfo(e.target.value)} rows={2} style={{width:'100%',padding:10,background:'#111',border:'1px solid #333',color:'#e8e8e8'}} />
        <label>Events</label>
        <textarea value={setupEvents} onChange={e=>setSetupEvents(e.target.value)} rows={2} style={{width:'100%',padding:10,background:'#111',border:'1px solid #333',color:'#e8e8e8'}} />
        <label>Calming methods</label>
        <textarea value={setupCalm} onChange={e=>setSetupCalm(e.target.value)} rows={3} style={{width:'100%',padding:10,background:'#111',border:'1px solid #333',color:'#e8e8e8'}} />
        <button onClick={onFinish} style={{background:'#c9a227',color:'#000',border:'none',padding:'12px',borderRadius:8,width:'100%',marginTop:12}}>Start Logging</button>
        <button onClick={onCancel} style={{background:'transparent',color:'#e8e8e8',border:'1px solid #333',padding:'10px',borderRadius:6,width:'100%',marginTop:8}}>Cancel</button>
      </div>
    </div>
  );
}