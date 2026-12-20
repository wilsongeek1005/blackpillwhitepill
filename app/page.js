'use client';

import { useEffect, useState } from 'react';
import { createClient } from '../lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function Home() {
  const supabase = createClient();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function signUp() {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setMessage(error.message);
    } else {
      router.push('/check-email');
    }
  }

  async function signIn() {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setMessage(error ? error.message : 'Signed in.');
  }

  async function signOut() {
    await supabase.auth.signOut();
    setMessage('Signed out.');
  }

  if (user) {
    return (
      <div>
        <h1>Welcome</h1>
        <p>Logged in as {user.email}</p>
        <button onClick={signOut}>Sign out</button>
        <hr />
        <p><a href="/loosh">Open Loosh Log</a></p>
        <p>8 Cs questionnaire coming next.</p>
      </div>
    );
  }

  return (
    <div>
      <h1>Black Pill White Pill – Resources</h1>
      <p>Sign in or create an account to use the tools.</p>

      <div>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div>
        <input
          type={showPassword ? 'text' : 'password'}
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="button" onClick={() => setShowPassword(!showPassword)}>
          {showPassword ? 'Hide' : 'Show'}
        </button>
      </div>

      <div>
        <button onClick={signIn}>Sign in</button>
        <button onClick={signUp}>Sign up</button>
      </div>

      {message && <p>{message}</p>}
    </div>
  );
}
