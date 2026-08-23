'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getClient, isSupabaseConfigured } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isSupabaseConfigured()) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center px-6 gap-6"
        style={{ background: 'var(--bg)' }}>
        <div style={{ fontSize: 48 }}>⚙️</div>
        <div className="text-center max-w-sm">
          <h2 style={{ fontWeight: 800, fontSize: 20, color: 'var(--text-primary)', marginBottom: 8 }}>
            Supabase Belum Dikonfigurasikan
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7, marginBottom: 16 }}>
            Tambah <code style={{ background: 'var(--border)', padding: '2px 6px', borderRadius: 4, fontSize: 12 }}>.env.local</code> dengan
            URL dan Anon Key Supabase anda untuk mengaktifkan ciri cloud & kumpulan.
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: 12, marginBottom: 24 }}>
            Lihat <code>.env.example</code> untuk panduan.
          </p>
          <Link href="/" className="px-6 py-3 rounded-xl font-semibold text-sm inline-block"
            style={{ background: 'var(--accent)', color: '#fff', textDecoration: 'none' }}>
            Teruskan Tanpa Log Masuk
          </Link>
        </div>
      </div>
    );
  }

  const handleLogin = async () => {
    if (!email || !password) { setMsg({ type: 'error', text: 'Sila isi semua maklumat.' }); return; }
    setLoading(true); setMsg(null);
    const { error } = await getClient().auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) { setMsg({ type: 'error', text: error.message === 'Invalid login credentials' ? 'E-mel atau kata laluan salah.' : error.message }); return; }
    router.push('/');
  };

  const handleSignup = async () => {
    if (!name || !email || !password) { setMsg({ type: 'error', text: 'Sila isi semua maklumat.' }); return; }
    if (password.length < 6) { setMsg({ type: 'error', text: 'Kata laluan mestilah sekurang-kurangnya 6 aksara.' }); return; }
    setLoading(true); setMsg(null);
    const { error } = await getClient().auth.signUp({
      email, password,
      options: { data: { name }, emailRedirectTo: `${window.location.origin}/auth/callback` }
    });
    setLoading(false);
    if (error) { setMsg({ type: 'error', text: error.message }); return; }
    setMsg({ type: 'success', text: 'Akaun berjaya dicipta! Semak e-mel anda untuk pengesahan.' });
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-5 py-10"
      style={{ background: 'var(--bg)' }}>
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 style={{ fontSize: 22, fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
            Quran Taujih Trainer
          </h1>
          <p style={{ fontSize: 11, color: 'var(--gold)', fontWeight: 600, letterSpacing: '0.1em', marginTop: 4 }}>
            RECALL · REFLECT · DELIVER
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl p-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          {/* Tabs */}
          <div className="flex rounded-xl overflow-hidden mb-6" style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
            {(['login', 'signup'] as const).map(t => (
              <button key={t} onClick={() => { setTab(t); setMsg(null); }}
                className="flex-1 py-2.5 text-sm font-semibold"
                style={{
                  background: tab === t ? 'var(--accent)' : 'transparent',
                  color: tab === t ? '#fff' : 'var(--text-secondary)',
                }}>
                {t === 'login' ? 'Log Masuk' : 'Daftar'}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-4">
            {tab === 'signup' && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                  NAMA
                </label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="Nama anda"
                  className="w-full px-4 py-3 rounded-xl text-sm"
                  style={{ background: 'var(--bg)', border: '1.5px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }} />
              </div>
            )}

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                E-MEL
              </label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@email.com"
                className="w-full px-4 py-3 rounded-xl text-sm"
                style={{ background: 'var(--bg)', border: '1.5px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }} />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 6 }}>
                KATA LALUAN
              </label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                placeholder={tab === 'signup' ? 'Minimum 6 aksara' : '••••••••'}
                className="w-full px-4 py-3 rounded-xl text-sm"
                style={{ background: 'var(--bg)', border: '1.5px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }}
                onKeyDown={e => e.key === 'Enter' && (tab === 'login' ? handleLogin() : handleSignup())} />
            </div>

            {msg && (
              <div className="rounded-lg px-4 py-3 text-sm"
                style={{ background: msg.type === 'success' ? 'var(--success-light)' : 'var(--danger-light)', color: msg.type === 'success' ? 'var(--success)' : 'var(--danger)' }}>
                {msg.text}
              </div>
            )}

            <button onClick={tab === 'login' ? handleLogin : handleSignup} disabled={loading}
              className="w-full py-4 rounded-xl font-bold text-sm mt-2"
              style={{ background: loading ? 'var(--border)' : 'var(--accent)', color: loading ? 'var(--text-muted)' : '#fff' }}>
              {loading ? 'Memproses...' : tab === 'login' ? 'Log Masuk' : 'Cipta Akaun'}
            </button>
          </div>
        </div>

        <div className="text-center mt-6">
          <Link href="/" style={{ color: 'var(--text-muted)', fontSize: 13, textDecoration: 'none' }}>
            Teruskan tanpa log masuk →
          </Link>
        </div>
      </div>
    </div>
  );
}
