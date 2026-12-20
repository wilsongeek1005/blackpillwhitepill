import { fullRecommendations } from '../lib/recommendations';

export default function RecommendationsModal({ recModal, onClose }) {
  if (!recModal) return null;
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.75)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:300}}>
      <div style={{background:'#1a1a1a',border:'1px solid #333',borderRadius:12,padding:24,width:'90%',maxWidth:600,maxHeight:'85vh',overflowY:'auto'}}>
        <h3>Recommendations</h3>
        <p><strong>{recModal.name}</strong> <span style={{color:'#888'}}>({recModal.source_type})</span></p>
        <div style={{whiteSpace:'pre-wrap',lineHeight:1.6}}>
          {fullRecommendations[recModal.source_type] || 'Recommendations for this source type will appear here.'}
        </div>
        <button onClick={onClose} style={{background:'#c9a227',color:'#000',border:'none',padding:'10px 20px',borderRadius:8,marginTop:16}}>Close</button>
      </div>
    </div>
  );
}