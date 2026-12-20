'use client';

import { useEffect, useState } from 'react';
import { createClient } from '../../lib/supabase/client';
import { useRouter } from 'next/navigation';

const defaultCalming = ['Nothing','Meditate','Talk to someone','Walk / ground','Doom scroll','Drink alcohol','Retail therapy','Prescription drugs','Overwork','Other'];
const emotionsList = ['Fear','Anger','Shame','Anxiety','Sadness','Guilt','Disgust'];
const recoveryLabels = {1:'under 1 hour',2:'1–3 hours',3:'3–8 hours',4:'1–2 days',5:'more than 2 days'};

export default function LooshLog() {
  const supabase = createClient();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [setupComplete, setSetupComplete] = useState(false);
  const [view, setView] = useState('home');
  const [message, setMessage] = useState('');

  // Data
  const [sources, setSources] = useState([]);
  const [calmingMethods, setCalmingMethods] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [entries, setEntries] = useState([]);

  // Modals
  const [showSetup, setShowSetup] = useState(false);
  const [showLog, setShowLog] = useState(false);

  // Setup form
  const [setupPeople, setSetupPeople] = useState('');
  const [setupPlaces, setSetupPlaces] = useState('');
  const [setupInfo, setSetupInfo] = useState('');
  const [setupEvents, setSetupEvents] = useState('');
  const [setupCalm, setSetupCalm] = useState(defaultCalming.join('\n'));

  // Log form
  const [logEmotion, setLogEmotion] = useState('');
  const [logSourceType, setLogSourceType] = useState('');
  const [logSourceId, setLogSourceId] = useState('');
  const [logSeverity, setLogSeverity] = useState(3);
  const [logRecovery, setLogRecovery] = useState(3);
  const [logCalming, setLogCalming] = useState('');
  const [logNote, setLogNote] = useState('');

  useEffect(() => { init(); }, []);

  async function init() {
    const { data } = await supabase.auth.getUser();
    if (!data.user) { router.push('/'); return; }
    setUser(data.user);
    await loadAll(data.user.id);
    setLoading(false);
  }

  async function loadAll(userId) {
    const { data: src } = await supabase.from('loosh_sources').select('*').eq('user_id', userId);
    const { data: per } = await supabase.from('loosh_periods').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    // For simplicity we store calming methods and entries in a flexible way;
    // you can expand the schema later. For now we keep calming in local state + a note field if needed.
    setSources(src || []);
    setPeriods(per || []);
    setSetupComplete((src && src.length > 0) || (per && per.length > 0));
  }

  async function finishSetup() {
    const add = async (text, type) => {
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      for (const name of lines) {
        await supabase.from('loosh_sources').insert({ user_id: user.id, source_type: type, name });
      }
    };
    await add(setupPeople, 'person');
    await add(setupPlaces, 'place');
    await add(setupInfo, 'information');
    await add(setupEvents, 'event');

    const calmLines = setupCalm.split('\n').map(l => l.trim()).filter(Boolean);
    setCalmingMethods(calmLines.map(name => ({ id: name, name })));

    // Start first period
    await supabase.from('loosh_periods').insert({
      user_id: user.id,
      start_date: new Date().toISOString().split('T')[0]
    });

    setShowSetup(false);
    setSetupComplete(true);
    await loadAll(user.id);
    setView('home');
  }

  async function startNewPeriod() {
    await supabase.from('loosh_periods').insert({
      user_id: user.id,
      start_date: new Date().toISOString().split('T')[0]
    });
    await loadAll(user.id);
  }

  const openPeriod = periods.find(p => !p.is_locked);

  async function saveEntry() {
    if (!openPeriod || !logEmotion || !logSourceId) {
      setMessage('Emotion and source required');
      return;
    }
    // Store entry details in the sources table for now (or expand schema later)
    await supabase.from('loosh_sources').insert({
      user_id: user.id,
      period_id: openPeriod.id,
      source_type: logSourceType,
      name: sources.find(s => s.id === logSourceId)?.name || 'entry',
      severity: Number(logSeverity),
      recovery: Number(logRecovery),
      is_masking: false
    });
    setShowLog(false);
    setMessage('Entry saved');
    await loadAll(user.id);
  }

  async function seedSample() {
    if (!openPeriod) await startNewPeriod();
    const p = periods.find(x => !x.is_locked) || (await loadAll(user.id), periods[0]);
    // simple seed
    await supabase.from('loosh_sources').insert([
      { user_id: user.id, period_id: openPeriod?.id, source_type: 'person', name: 'Family member', severity: 4, recovery: 4 },
      { user_id: user.id, period_id: openPeriod?.id, source_type: 'information', name: 'Social media', severity: 3, recovery: 3 }
    ]);
    setMessage('Sample data added');
    await loadAll(user.id);
  }

  async function clearAll() {
