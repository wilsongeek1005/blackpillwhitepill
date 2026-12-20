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
    let open = periods.find(p => !p.is_locked);
    if (!open) {
      const { data } = await supabase.from('loosh_periods').insert({
        user_id: user.id,
        start_date: new Date().toISOString().split('T')[0]
      }).select().single();
      open = data;
    }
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

  const devTools = (
    <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: '#1a1a1a', borderTop: '1px solid #333', padding: '10px 16px', display: 'flex', gap: 8, flexWrap: 'wrap', zIndex: 100 }}>
      <strong style={{ marginRight: 8 }}>Dev Tools:</strong>
      <button onClick={seedSample} style={{ background: 'transparent', color: '#e8e8e8', border: '1px solid #333', padding: '6px 12px', borderRadius: 6 }}>Seed sample</button>
      <button onClick={clearAll} style={{ background: 'transparent', color: '#c44', border: '1px solid #333', padding: '6px 12px', borderRadius: 6 }}>Clear all</button>
      <button onClick={signOut} style={{ background: 'transparent', color: '#e8e8e8', border: '1px solid #333', padding: '6px 12px', borderRadius: 6 }}>Sign out</button>
      {message && <span style={{ color: '#c9a227', marginLeft: 8 }}>{message}</span>}
    </div>
  );

  if (!setupComplete) {
    return (
      <div style={darkPage}>
        <div style={{ maxWidth: 640, margin: '4rem auto', padding: '0 1rem 6rem' }}>
          <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 10, padding: 24 }}>
