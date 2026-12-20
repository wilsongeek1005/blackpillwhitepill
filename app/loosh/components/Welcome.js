export default function Welcome({ onGetStarted }) {
  return (
    <div style={{maxWidth:640,margin:'4rem auto',padding:'0 1rem 6rem'}}>
      <div style={{background:'#1a1a1a',border:'1px solid #333',borderRadius:10,padding:24}}>
        <h2>Loosh Log</h2>
        <p>Congratulations on being a badass with the courage to look at your negative emotions and how they're influencing your life. This is a powerful tool that will really serve you if you commit to it.</p>
        <p>The Loosh Log is a 7-day record of every situation that produces a negative emotion. Each entry is tied to Person, Place, Information, or Event sources. At the end of the week the app shows the highest-cost sources, most-used calming methods, and overall load.</p>
        <button onClick={onGetStarted} style={{background:'#c9a227',color:'#000',border:'none',padding:'12px 24px',borderRadius:8,fontWeight:600,width:'100%',marginTop:16}}>Get Started</button>
      </div>
    </div>
  );
}