'use client';

import { useEffect, useState } from 'react';
import { createClient } from '../../lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function LooshLog() {
  const supabase = createClient();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [periods, setPeriods] = useState([]);
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  // Form state for new source
  const [sourceType, setSourceType] = useState('Person');
  const [sourceName, setSourceName] = useState('');
  const [severity, setSeverity] = useState(5);
  const [recovery, setRecovery] = useState(5);
  const [isMasking, setIsMasking] = useState(false);

  useEffect(() => {
    checkUser();
  }, []);

  async function checkUser() {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      router.push('/');
      return;
    }
    setUser(data.user);
    await loadData(data.user.id);
    setLoading(false);
  }

  async function loadData(userId) {
    const { data: p } = await supabase
      .from('loosh_periods')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    setPeriods(p || []);

    const { data: s } = await supabase
      .from('loosh_sources')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    setSources(s || []);
  }

  async function createPeriod() {
    const { data, error } = await supabase
      .from('loosh_periods')
      .insert({ user_id: user.id, start_date: new Date().toISOString().split('T')[0] })
      .select()
      .single();
    if (error) setMessage(error.message);
    else {
      setMessage('Period started');
      loadData(user.id);
    }
  }

  async function addSource() {
    const openPeriod = periods.find(p => !p.is_locked);
    if (!openPeriod) {
      setMessage('Start a period first');
      return;
    }
    const { error } = await supabase.from('loosh_sources').insert({
      period_id: openPeriod.id,
      user_id: user.id,
      source_type: sourceType,
      name: sourceName,
      severity: Number(severity),
      recovery: Number(recovery),
      is_masking: isMasking,
    });
    if (error) setMessage(error.message);
    else {
      setMessage('Source added');
      setSourceName('');
      loadData(user.id);
    }
  }

  async function lockPeriod(periodId) {
    const periodSources = sources.filter(s => s.period_id === periodId);
    const totalSeverity = periodSources.reduce((sum, s) => sum + (s.severity || 0), 0);
    const avgRecovery = periodSources.length
      ? periodSources.reduce((sum, s) => sum + (s.recovery || 0), 0) / periodSources.length
      : 0;
    const overallLoad = totalSeverity * avgRecovery;

    const { error } = await supabase
      .from('loosh_periods')
      .update({ is_locked: true, end_date: new Date().toISOString().split('T')[0], overall_load: overallLoad })
      .eq('id', periodId);
    if (error) setMessage(error.message);
    else {
      setMessage('Period locked');
      loadData(user.id);
    }
  }

  // --- Dev / testing tools ---
  async function seedSample() {
    // Create a period and a few sources
    const { data: period } = await supabase
      .from('loosh_periods')
      .insert({ user_id: user.id, start_date: new Date().toISOString().split('T')[0] })
      .select()
      .single();
    if (!period) return;

    const samples = [
      { source_type: 'Person', name: 'Sample Person', severity: 7, recovery: 4, is_masking: false },
      { source_type: 'Place', name: 'Sample Place', severity: 5, recovery: 6, is_masking: true },
      { source_type: 'Event', name: 'Sample Event', severity: 8, recovery: 3, is_masking: false },
    ];
    for (const s of samples) {
      await supabase.from('loosh_sources').insert({ ...s, period_id: period.id, user_id: user.id });
    }
    setMessage('Sample data seeded');
    loadData(user.id);
  }

  async function clearMyData() {
    await supabase.from('loosh_sources').delete().eq('user_id', user.id);
    await supabase.from('loosh_periods').delete().eq('user_id', user.id);
    setMessage('All Loosh data cleared');
    loadData(user.id);
  }

  async function signOut() {
    await supabase.auth.signOut();
    router.push('/');
  }

  if (loading) return <p>Loading…</p>;

  const openPeriod = periods.find(p => !p.is_locked);

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <h1>Loosh Log</h1>
      <p>Logged in as {user.email}</p>
      <button onClick={signOut}>Sign out</button>

      <hr />
      <h2>Dev Tools</h2>
      <button onClick={seedSample}>Seed sample data</button>{' '}
      <button onClick={clearMyData}>Clear all my data</button>{' '}
      {openPeriod && <button onClick={() => lockPeriod(openPeriod.id)}>Force-lock current period</button>}
      {message && <p><em>{message}</em></p>}

      <hr />
      <h2>Current Period</h2>
      {!openPeriod ? (
        <button onClick={createPeriod}>Start new period</button>
      ) : (
        <div>
          <p>Open period started {openPeriod.start_date}</p>
          <button onClick={() => lockPeriod(openPeriod.id)}>Lock / complete period</button>
        </div>
      )}

      <h3>Add source</h3>
      <select value={sourceType} onChange={e => setSourceType(e.target.value)}>
        <option>Person</option>
        <option>Place</option>
        <option>Information</option>
        <option>Event</option>
      </select>
      <input placeholder="Name" value={sourceName} onChange={e => setSourceName(e.target.value)} />
      <label>Severity <input type="number" min="1" max="10" value={severity} onChange={e => setSeverity(e.target.value)} /></label>
      <label>Recovery <input type="number" min="1" max="10" value={recovery} onChange={e => setRecovery(e.target.value)} /></label>
      <label><input type="checkbox" checked={isMasking} onChange={e => setIsMasking(e.target.checked)} /> Masking</label>
      <button onClick={addSource}>Add source</button>

      <h3>Sources in open period</h3>
      <ul>
        {sources.filter(s => openPeriod && s.period_id === openPeriod.id).map(s => (
          <li key={s.id}>
            {s.source_type}: {s.name} — sev {s.severity}, rec {s.recovery} {s.is_masking ? '(masking)' : ''}
          </li>
        ))}
      </ul>

      <h2>Past periods</h2>
      <ul>
        {periods.filter(p => p.is_locked).map(p => (
          <li key={p.id}>
            {p.start_date} → {p.end_date} — Overall Load: {p.overall_load?.toFixed(1) ?? '—'}
          </li>
        ))}
      </ul>
    </div>
  );
}
