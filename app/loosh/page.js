'use client';

import { useEffect, useState } from 'react';
import { createClient } from '../../lib/supabase/client';
import { useRouter } from 'next/navigation';

const defaultCalming = ['Nothing','Meditate','Talk to someone','Walk / ground','Doom scroll','Drink alcohol','Retail therapy','Prescription drugs','Overwork','Other'];
const emotionsList = ['Fear','Anger','Shame','Anxiety','Sadness','Guilt','Disgust'];

export default function LooshLog() {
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

  useEffect(() => {
    init();
  }, []);

  async function init() {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      router.push('/');
      return;
    }
    setUser(data.user);
    await loadAll(data.user.id);
    setLoading(false);
  }

  async function loadAll(userId) {
    const { data: src } = await supabase.from('loosh_sources').select('*').eq('user_id', userId);
    const { data: per } = await supabase.from('loosh_periods').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    setSources(src || []);
    setPeriods(per || []);
    setSetupComplete((src && src.length > 0) || (per && per.length > 0));
  }

  async function finishSetup() {
    const addLines = async (text, type) => {
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      for (const name of lines) {
        await supabase.from('loosh_sources').insert({ user_id: user.id, source_type: type, name });
      }
    };
    await addLines(setupPeople, 'person');
    await addLines(setupPlaces, 'place');
    await addLines(setupInfo, 'information');
    await addLines(setupEvents, 'event');
    await supabase.from('loosh_periods').insert({
      user_id: user.id,
      start_date: new Date().toISOString().split('T')[0]
    });
    setShowSetup(false);
    setSetupComplete(true);
    await loadAll(user.id);
  }

  async function seedSample() {
    const open = periods.find(p => !p.is_locked);
    if (!open) return;
    await supabase.from('loosh_sources').insert([
      { user_id: user.id, period_id: open.id, source_type: 'person', name: 'Family member', severity: 4, recovery: 4 },
      { user_id: user.id, period_id: open.id, source_type: 'information', name: 'Social media', severity: 3, recovery: 3 }
    ]);
    setMessage('Sample data added');
    await loadAll(user.id);
  }

  async function clearAll() {
    await supabase.from('loosh_sources').delete().eq('user_id', user.id);
    await supabase.from('loosh_periods').delete().eq('user_id', user.id);
    setSetupComplete(false);
    setSources([]);
    setPeriods([]);
    setMessage('All data cleared');
  }

  async function saveEntry() {
    const open = periods.find(p => !p.is_locked);
    if (!open || !logEmotion || !logSourceId) {
      setMessage('Emotion and source required');
      return;
    }
    const src = sources.find(s => s.id === logSourceId);
    await supabase.from('loosh_sources').insert({
      user_id: user.id,
      period_id: open.id,
      source_type: logSourceType,
      name: src ? src.name : 'entry',
      severity: Number(logSeverity),
      recovery: Number(logRecovery)
    });
    setShowLog(false);
    setMessage('Entry saved');
    await loadAll(user.id);
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.push('/');
  }

  if (loading) {
    return <div style={{ padding: 40, background: '#0f0f0f', color: '#e8e8e8', minHeight: '100vh' }}>Loading…</div>;
  }

  const darkPage = { background: '#0f0f0f', color: '#e8e8e8', minHeight: '100vh', fontFamily: 'system-ui, sans-serif' };
  const openPeriod = periods.find(p => !p.is_locked);

  if (!setupComplete) {
    return (
      <div style={darkPage}>
        <div style={{ maxWidth: 640, margin: '4rem auto', padding: '0 1rem' }}>
          <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 10, padding: 24 }}>
            <h2>Loosh Log</h2>
            <p>Congratulations on being a badass with the courage to look at your negative emotions and how they're influencing your life. This is a powerful tool that will really serve you if you commit to it.</p>
            <p>The Loosh Log is a 7-day record of every situation that produces a negative emotion. Each entry is tied to Person, Place, Information, or Event sources. At the end of the week the app shows the highest-cost sources, most-used calming methods, and overall load.</p>
            <button onClick={() => setShowSetup(true)} style={{ background: '#c9a227', color: '#000', border: 'none', padding: '12px 24px', borderRadius: 8, fontWeight: 600, width: '100%', marginTop: 16 }}>Get Started</button>
          </div>
          <div style={{ marginTop: 24, textAlign: 'center' }}>
            <button onClick={signOut} style={{ background: 'transparent', color: '#e8e8e8', border: '1px solid #333', padding: '8px 16px', borderRadius: 6 }}>Sign out</button>
          </div>
        </div>
        {showSetup && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 12, padding: 24, width: '90%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto' }}>
              <h3>Setup</h3>
              <label>People</label>
              <textarea value={setupPeople} onChange={e => setSetupPeople(e.target.value)} rows={2} style={{ width: '100%', padding: 10, background: '#111', border: '1px solid #333', color: '#e8e8e8' }} />
              <label>Places</label>
              <textarea value={setupPlaces} onChange={e => setSetupPlaces(e.target.value)} rows={2} style={{ width: '100%', padding: 10, background: '#111', border: '1px solid #333', color: '#e8e8e8' }} />
              <label>Information</label>
              <textarea value={setupInfo} onChange={e => setSetupInfo(e.target.value)} rows={2} style={{ width: '100%', padding: 10, background: '#111', border: '1px solid #333', color: '#e8e8e8' }} />
              <label>Events</label>
              <textarea value={setupEvents} onChange={e => setSetupEvents(e.target.value)} rows={2} style={{ width: '100%', padding: 10, background: '#111', border: '1px solid #333', color: '#e8e8e8' }} />
              <label>Calming methods</label>
              <textarea value={setupCalm} onChange={e => setSetupCalm(e.target.value)} rows={3} style={{ width: '100%', padding: 10, background: '#111', border: '1px solid #333', color: '#e8e8e8' }} />
              <button onClick={finishSetup} style={{ background: '#c9a227', color: '#000', border: 'none', padding: '12px', borderRadius: 8, width: '100%', marginTop: 12 }}>Start Logging</button>
              <button onClick={() => setShowSetup(false)} style={{ background: 'transparent', color: '#e8e8e8', border: '1px solid #333', padding: '10px', borderRadius: 6, width: '100%', marginTop: 8 }}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={darkPage}>
      <header style={{ padding: '16px 20px', borderBottom: '1px solid #333', background: '#1a1a1a' }}>
        <h1 style={{ margin: 0, fontSize: '1.25rem' }}>Loosh Log</h1>
      </header>
      <nav style={{ display: 'flex', gap: 8, padding: '12px 20px', background: '#1a1a1a', borderBottom: '1px solid #333' }}>
        {['home', 'log', 'reports', 'history'].map(v => (
          <button key={v} onClick={() => setView(v)} style={{ background: view === v ? '#c9a227' : 'transparent', color: view === v ? '#000' : '#e8e8e8', border: '1px solid #333', padding: '8px 16px', borderRadius: 6 }}>
            {v.charAt(0).toUpperCase() + v.slice(1)}
          </button>
        ))}
      </nav>
      <main style={{ padding: 20, maxWidth: 800, margin: '0 auto', paddingBottom: 80 }}>
        {view === 'home' && (
          <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 10, padding: 20 }}>
            <p>Logging is active. Use the button below to record an event.</p>
            <button onClick={() => setShowLog(true)} style={{ background: '#c9a227', color: '#000', border: 'none', padding: '12px 24px', borderRadius: 8, fontWeight: 600, width: '100%' }}>Log New Event</button>
          </div>
        )}
        {view === 'log' && (
          <div>
            <button onClick={() => setShowLog(true)} style={{ background: '#c9a227', color: '#000', border: 'none', padding: '12px 24px', borderRadius: 8, fontWeight: 600, width: '100%', marginBottom: 16 }}>Log New Event</button>
            <p style={{ color: '#888' }}>Your entries will appear here.</p>
          </div>
        )}
        {view === 'reports' && <p>Reports coming soon.</p>}
        {view === 'history' && <p>History coming soon.</p>}
      </main>
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: '#1a1a1a', borderTop: '1px solid #333', padding: '10px 16px', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button onClick={seedSample} style={{ background: 'transparent', color: '#e8e8e8', border: '1px solid #333', padding: '6px 12px', borderRadius: 6 }}>Seed sample</button>
        <button onClick={clearAll} style={{ background: 'transparent', color: '#c44', border: '1px solid #333', padding: '6px 12px', borderRadius: 6 }}>Clear all</button>
        <button onClick={signOut} style={{ background: 'transparent', color: '#e8e8e8', border: '1px solid #333', padding: '6px 12px', borderRadius: 6 }}>Sign out</button>
        {message && <span style={{ color: '#c9a227' }}>{message}</span>}
      </div>
      {showLog && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 12, padding: 24, width: '90%', maxWidth: 480 }}>
            <h3>Log New Event</h3>
            <label>Emotion</label>
            <select value={logEmotion} onChange={e => setLogEmotion(e.target.value)} style={{ width: '100%', padding: 10, background: '#111', border: '1px solid #333', color: '#e8e8e8' }}>
              <option value="">Select…</option>
              {emotionsList.map(e => <option key={e}>{e}</option>)}
            </select>
            <label>Source type</label>
            <select value={logSourceType} onChange={e => { setLogSourceType(e.target.value); setLogSourceId(''); }} style={{ width: '100%', padding: 10, background: '#111', border: '1px solid #333', color: '#e8e8e8' }}>
              <option value="">Select type…</option>
              <option value="person">Person</option>
              <option value="place">Place</option>
              <option value="information">Information</option>
              <option value="event">Event</option>
            </select>
            <label>Source</label>
            <select value={logSourceId} onChange={e => setLogSourceId(e.target.value)} style={{ width: '100%', padding: 10, background: '#111', border: '1px solid #333', color: '#e8e8e8' }}>
              <option value="">Select source…</option>
              {sources.filter(s => s.source_type === logSourceType).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <label>Severity</label>
            <select value={logSeverity} onChange={e => setLogSeverity(e.target.value)} style={{ width: '100%', padding: 10, background: '#111', border: '1px solid #333', color: '#e8e8e8' }}>
              {[1,2,3,4,5].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <label>Recovery</label>
            <select value={logRecovery} onChange={e => setLogRecovery(e.target.value)} style={{ width: '100%', padding: 10, background: '#111', border: '1px solid #333', color: '#e8e8e8' }}>
              <option value="1">under 1 hour</option>
              <option value="2">1–3 hours</option>
              <option value="3">3–8 hours</option>
              <option value="4">1–2 days</option>
              <option value="5">more than 2 days</option>
            </select>
            <button onClick={saveEntry} style={{ background: '#c9a227', color: '#000', border: 'none', padding: '12px', borderRadius: 8, width: '100%', marginTop: 12 }}>Save</button>
            <button onClick={() => setShowLog(false)} style={{ background: 'transparent', color: '#e8e8e8', border: '1px solid #333', padding: '10px', borderRadius: 6, width: '100%', marginTop: 8 }}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
