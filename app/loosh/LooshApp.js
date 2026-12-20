'use client';

import { useEffect, useState } from 'react';
import { createClient } from '../../lib/supabase/client';
import { useRouter } from 'next/navigation';
import Welcome from './components/Welcome';
import SetupModal from './components/SetupModal';
import LogView from './components/LogView';
import ReportsView from './components/ReportsView';
import HistoryView from './components/HistoryView';
import DevTools from './components/DevTools';
import RecommendationsModal from './components/RecommendationsModal';

const defaultCalming = ['Nothing','Meditate','Talk to someone','Walk / ground','Doom scroll','Drink alcohol','Retail therapy','Prescription drugs','Overwork','Other'];
const emotionsList = ['Fear','Anger','Shame','Anxiety','Sadness','Guilt','Disgust'];

export default function LooshApp() {
  const supabase = createClient();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [setupComplete, setSetupComplete] = useState(false);
  const [view, setView] = useState('home');
  const [message, setMessage] = useState('');
  const [sources, setSources] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [showSetup, setShowSetup] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [historyExpandedId, setHistoryExpandedId] = useState(null);
  const [recModal, setRecModal] = useState(null);
  const [setupPeople, setSetupPeople] = useState('');
  const [setupPlaces, setSetupPlaces] = useState('');
  const [setupInfo, setSetupInfo] = useState('');
  const [setupEvents, setSetupEvents] = useState('');
  const [setupCalm, setSetupCalm] = useState(defaultCalming.join('\n'));
  const [logEmotion, setLogEmotion] = useState('');
  const [logSourceType, setLogSourceType] = useState('');
  const [logSourceId, setLogSourceId] = useState('');
  const [logSeverity, setLogSeverity] = useState(3);
  const [logRecovery, setLogRecovery] = useState(3);
  const [logCalming, setLogCalming] = useState('');

  useEffect(() => { init(); }, []);

  async function init() {
    const { data } = await supabase.auth.getUser();
    if (!data.user) { router.push('/'); return; }
    setUser(data.user);
    await loadAll(data.user.id, true);
    setLoading(false);
  }

  async function loadAll(userId, fromInit = false) {
    const { data: src } = await supabase.from('loosh_sources').select('*').eq('user_id', userId);
    const { data: per } = await supabase.from('loosh_periods').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    setSources(src || []);
    setPeriods(per || []);
    if (fromInit) setSetupComplete((per && per.length > 0));
  }

  async function finishSetup() {
    const add = async (txt, type) => {
      for (const name of txt.split('\n').map(l => l.trim()).filter(Boolean)) {
        await supabase.from('loosh_sources').insert({ user_id: user.id, source_type: type, name });
      }
    };
    await add(setupPeople, 'person');
    await add(setupPlaces, 'place');
    await add(setupInfo, 'information');
    await add(setupEvents, 'event');
    await supabase.from('loosh_periods').insert({ user_id: user.id, start_date: new Date().toISOString().split('T')[0], is_locked: false });
    setShowSetup(false);
    setSetupComplete(true);
    setView('log');
    setMessage('Setup complete');
    await loadAll(user.id);
  }

  async function seedSample() {
    let open = periods.find(p => p.is_locked !== true);
    if (!open) {
      const { data: period } = await supabase.from('loosh_periods').insert({
        user_id: user.id,
        start_date: new Date().toISOString().split('T')[0],
        is_locked: false
      }).select().single();
      open = period;
    }
    if (open) {
      await supabase.from('loosh_sources').insert([
        { user_id: user.id, period_id: open.id, source_type: 'person', name: 'Family member', emotion: 'Anger', severity: 5, recovery: 4, calming_method: 'Drink alcohol' },
        { user_id: user.id, period_id: open.id, source_type: 'person', name: 'Coworker', emotion: 'Anxiety', severity: 3, recovery: 2, calming_method: 'Walk / ground' },
        { user_id: user.id, period_id: open.id, source_type: 'information', name: 'Social media', emotion: 'Anxiety', severity: 4, recovery: 3, calming_method: 'Doom scroll' },
        { user_id: user.id, period_id: open.id, source_type: 'information', name: 'News', emotion: 'Fear', severity: 3, recovery: 2, calming_method: 'Doom scroll' },
        { user_id: user.id, period_id: open.id, source_type: 'place', name: 'Office', emotion: 'Shame', severity: 4, recovery: 3, calming_method: 'Overwork' },
        { user_id: user.id, period_id: open.id, source_type: 'event', name: 'Work meeting', emotion: 'Anxiety', severity: 5, recovery: 4, calming_method: 'Nothing' },
        { user_id: user.id, period_id: open.id, source_type: 'event', name: 'Family dinner', emotion: 'Anger', severity: 4, recovery: 5, calming_method: 'Drink alcohol' }
      ]);
    }
    setSetupComplete(true);
    setMessage('Sample data added');
    await loadAll(user.id);
  }

  async function lockPeriod() {
    const open = periods.find(p => p.is_locked !== true);
    if (!open) { setMessage('No open period'); return; }
    const periodSources = sources.filter(s => s.period_id === open.id && s.severity);
    const totalSeverity = periodSources.reduce((sum, s) => sum + (s.severity || 0), 0);
    const avgRecovery = periodSources.length ? periodSources.reduce((sum, s) => sum + (s.recovery || 0), 0) / periodSources.length : 0;
    const overallLoad = Math.round(totalSeverity * avgRecovery * 10) / 10;
    const { error } = await supabase.from('loosh_periods').update({
      is_locked: true,
      end_date: new Date().toISOString().split('T')[0],
      overall_load: overallLoad
    }).eq('id', open.id);
    if (error) { setMessage('Lock error: ' + error.message); return; }
    setMessage('Period locked');
    setSelectedReportId(null);
    setView('reports');
    await loadAll(user.id);
  }

  async function clearAll() {
    await supabase.from('loosh_sources').delete().eq('user_id', user.id);
    await supabase.from('loosh_periods').delete().eq('user_id', user.id);
    setSetupComplete(false);
    setSources([]);
    setPeriods([]);
    setSelectedReportId(null);
    setHistoryExpandedId(null);
    setView('home');
    setMessage('All data cleared');
  }

  async function saveEntry() {
    const open = periods.find(p => p.is_locked !== true);
    if (!open || !logEmotion || !logSourceId) { setMessage('Emotion and source required'); return; }
    const src = sources.find(s => s.id === logSourceId);
    await supabase.from('loosh_sources').insert({
      user_id: user.id,
      period_id: open.id,
      source_type: logSourceType,
      name: src ? src.name : 'entry',
      emotion: logEmotion,
      severity: Number(logSeverity),
      recovery: Number(logRecovery),
      calming_method: logCalming || null
    });
    setShowLog(false);
    setMessage('Entry saved');
    await loadAll(user.id);
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.push('/');
  }

  if (loading) return <div style={{padding:40,background:'#0f0f0f',color:'#e8e8e8',minHeight:'100vh'}}>Loading…</div>;

  const pageStyle = { background:'#0f0f0f', color:'#e8e8e8', minHeight:'100vh', fontFamily:'system-ui' };
  const openPeriod = periods.find(p => p.is_locked !== true);
  const periodEntries = sources.filter(s => openPeriod && s.period_id === openPeriod.id && s.severity);
  const lockedPeriods = periods.filter(p => p.is_locked === true);
  const selectedPeriod = periods.find(p => p.id === selectedReportId);
  const reportSources = sources.filter(s => selectedReportId && s.period_id === selectedReportId && s.severity)
    .sort((a,b) => (b.severity * b.recovery) - (a.severity * a.recovery));

  const calmingCounts = {};
  reportSources.forEach(s => {
    if (s.calming_method) calmingCounts[s.calming_method] = (calmingCounts[s.calming_method] || 0) + 1;
  });
  const calmingRanked = Object.entries(calmingCounts).sort((a,b) => b[1] - a[1]);

  if (!setupComplete) {
    return (
      <div style={pageStyle}>
        <Welcome onGetStarted={() => setShowSetup(true)} />
        {showSetup && (
          <SetupModal
            setupPeople={setupPeople} setSetupPeople={setSetupPeople}
            setupPlaces={setupPlaces} setSetupPlaces={setSetupPlaces}
            setupInfo={setupInfo} setSetupInfo={setSetupInfo}
            setupEvents={setupEvents} setSetupEvents={setSetupEvents}
            setupCalm={setupCalm} setSetupCalm={setSetupCalm}
            onFinish={finishSetup}
            onCancel={() => setShowSetup(false)}
          />
        )}
        <DevTools onSeed={seedSample} onLock={lockPeriod} onClear={clearAll} onSignOut={signOut} message={message} />
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <header style={{padding:'16px 20px',borderBottom:'1px solid #333',background:'#1a1a1a'}}>
        <h1 style={{margin:0,fontSize:'1.25rem'}}>Loosh Log</h1>
      </header>
      <nav style={{display:'flex',gap:8,padding:'12px 20px',background:'#1a1a1a',borderBottom:'1px solid #333'}}>
        {['home','log','reports','history'].map(v => (
          <button key={v} onClick={() => { setView(v); setSelectedReportId(null); setHistoryExpandedId(null); }} style={{background:view===v?'#c9a227':'transparent',color:view===v?'#000':'#e8e8e8',border:'1px solid #333',padding:'8px 16px',borderRadius:6}}>
            {v[0].toUpperCase() + v.slice(1)}
          </button>
        ))}
      </nav>
      <main style={{padding:20,maxWidth:800,margin:'0 auto',paddingBottom:100}}>
        {view === 'home' && (
          <div style={{background:'#1a1a1a',border:'1px solid #333',borderRadius:10,padding:20}}>
            <p>Logging is active.</p>
            <button onClick={() => setShowLog(true)} style={{background:'#c9a227',color:'#000',border:'none',padding:'12px 24px',borderRadius:8,fontWeight:600,width:'100%'}}>Log New Event</button>
          </div>
        )}
        {view === 'log' && <LogView openPeriod={openPeriod} periodEntries={periodEntries} onLogNew={() => setShowLog(true)} />}
        {view === 'reports' && (
          <ReportsView
            selectedReportId={selectedReportId}
            lockedPeriods={lockedPeriods}
            selectedPeriod={selectedPeriod}
            reportSources={reportSources}
            calmingRanked={calmingRanked}
            onSelectReport={setSelectedReportId}
            onBack={() => setSelectedReportId(null)}
            onOpenRec={setRecModal}
          />
        )}
        {view === 'history' && (
          <HistoryView
            periods={periods}
            sources={sources}
            historyExpandedId={historyExpandedId}
            setHistoryExpandedId={setHistoryExpandedId}
            onViewReport={(id) => { setSelectedReportId(id); setView('reports'); }}
          />
        )}
      </main>
      <DevTools onSeed={seedSample} onLock={lockPeriod} onClear={clearAll} onSignOut={signOut} message={message} />

      {showLog && (
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.75)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:200}}>
          <div style={{background:'#1a1a1a',border:'1px solid #333',borderRadius:12,padding:24,width:'90%',maxWidth:480,maxHeight:'90vh',overflowY:'auto'}}>
            <h3>Log New Event</h3>
            <label>Emotion</label>
            <select value={logEmotion} onChange={e => setLogEmotion(e.target.value)} style={{width:'100%',padding:10,background:'#111',border:'1px solid #333',color:'#e8e8e8'}}>
              <option value="">Select…</option>
              {emotionsList.map(e => <option key={e}>{e}</option>)}
            </select>
            <label>Source type</label>
            <select value={logSourceType} onChange={e => { setLogSourceType(e.target.value); setLogSourceId(''); }} style={{width:'100%',padding:10,background:'#111',border:'1px solid #333',color:'#e8e8e8'}}>
              <option value="">Select type…</option>
              <option value="person">Person</option>
              <option value="place">Place</option>
              <option value="information">Information</option>
              <option value="event">Event</option>
            </select>
            <label>Source</label>
            <select value={logSourceId} onChange={e => setLogSourceId(e.target.value)} style={{width:'100%',padding:10,background:'#111',border:'1px solid #333',color:'#e8e8e8'}}>
              <option value="">Select source…</option>
              {sources.filter(s => s.source_type === logSourceType && !s.severity).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <label>Severity</label>
            <select value={logSeverity} onChange={e => setLogSeverity(e.target.value)} style={{width:'100%',padding:10,background:'#111',border:'1px solid #333',color:'#e8e8e8'}}>
              {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <label>Recovery</label>
            <select value={logRecovery} onChange={e => setLogRecovery(e.target.value)} style={{width:'100%',padding:10,background:'#111',border:'1px solid #333',color:'#e8e8e8'}}>
              <option value="1">under 1 hour</option>
              <option value="2">1–3 hours</option>
              <option value="3">3–8 hours</option>
              <option value="4">1–2 days</option>
              <option value="5">more than 2 days</option>
            </select>
            <label>Calming method</label>
            <select value={logCalming} onChange={e => setLogCalming(e.target.value)} style={{width:'100%',padding:10,background:'#111',border:'1px solid #333',color:'#e8e8e8'}}>
              <option value="">Select…</option>
              {defaultCalming.map(c => <option key={c}>{c}</option>)}
            </select>
            <button onClick={saveEntry} style={{background:'#c9a227',color:'#000',border:'none',padding:'12px',borderRadius:8,width:'100%',marginTop:12}}>Save</button>
            <button onClick={() => setShowLog(false)} style={{background:'transparent',color:'#e8e8e8',border:'1px solid #333',padding:'10px',borderRadius:6,width:'100%',marginTop:8}}>Cancel</button>
          </div>
        </div>
      )}

      <RecommendationsModal recModal={recModal} onClose={() => setRecModal(null)} />
    </div>
  );
}