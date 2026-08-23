'use client';
import { useState } from 'react';
import Link from 'next/link';
import { BottomNav } from '@/components/bottom-nav';
import { AddAyahModal } from '@/components/add-ayah-modal';
import { SettingsModal } from '@/components/settings-modal';
import { useAyat } from '@/lib/use-ayat';
import { useAuth } from '@/lib/use-auth';
import { getDailyStats, getWeakestAyat, getRecallStatus, getOverdueAyat } from '@/lib/recall-engine';
import { isSupabaseConfigured } from '@/lib/supabase/client';

export default function HomePage() {
  const { state, user, profile, signOut } = useAuth();
  const { ayat, loading, addAyahCodes, reload } = useAyat(user?.id);
  const [showAdd, setShowAdd] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const stats = getDailyStats(ayat);
  const weakest = getWeakestAyat(ayat, 5);
  const overdue = getOverdueAyat(ayat);
  const configured = isSupabaseConfigured();

  return (
    <div className="min-h-dvh safe-bottom" style={{ background: 'var(--bg)' }}>
      {/* Header */}
      <header className="sticky top-0 z-40 px-5 pt-12 pb-4"
        style={{ background: 'var(--bg)', borderBottom: '1px solid var(--border)' }}>
        <div className="max-w-lg mx-auto flex items-start justify-between">
          <div>
            <h1 style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
              Quran Taujih Trainer
            </h1>
            <p style={{ fontSize: 11, color: 'var(--gold)', fontWeight: 600, marginTop: 2, letterSpacing: '0.08em' }}>
              RECALL · REFLECT · DELIVER
            </p>
          </div>
          <div className="flex items-center gap-2 mt-1">
            {configured && state === 'authenticated' && profile ? (
              <div className="flex items-center gap-2">
                {profile.streak > 0 && (
                  <div className="flex items-center gap-1 px-2 py-1 rounded-full"
                    style={{ background: 'var(--warning-light)', border: '1px solid var(--warning)' }}>
                    <span style={{ fontSize: 13 }}>🔥</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--warning)' }}>{profile.streak}</span>
                  </div>
                )}
                <button onClick={() => setShowSettings(true)}
                  className="w-9 h-9 flex items-center justify-center rounded-full text-sm font-bold"
                  style={{ background: 'var(--accent)', color: '#fff' }}>
                  {profile.name.charAt(0).toUpperCase()}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {configured && (
                  <Link href="/login"
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold"
                    style={{ background: 'var(--accent)', color: '#fff', textDecoration: 'none' }}>
                    Log Masuk
                  </Link>
                )}
                <button onClick={() => setShowSettings(true)} aria-label="Tetapan"
                  className="w-9 h-9 flex items-center justify-center rounded-full"
                  style={{ background: 'var(--border)' }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2">
                    <circle cx="12" cy="12" r="3"/>
                    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Auth banner */}
        {configured && state === 'authenticated' && profile && (
          <div className="max-w-lg mx-auto mt-3 px-3 py-2 rounded-xl flex items-center justify-between"
            style={{ background: 'var(--success-light)', border: '1px solid var(--success)30' }}>
            <span style={{ fontSize: 12, color: 'var(--success)', fontWeight: 500 }}>
              ☁️ Cloud sync aktif · {profile.name}
              {profile.groupId && <span style={{ color: 'var(--accent)' }}> · {profile.role}</span>}
            </span>
            <button onClick={signOut} style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Keluar
            </button>
          </div>
        )}
        {!configured && (
          <div className="max-w-lg mx-auto mt-3 px-3 py-2 rounded-xl"
            style={{ background: 'var(--warning-light)', border: '1px solid var(--warning)30' }}>
            <span style={{ fontSize: 11, color: 'var(--warning)', fontWeight: 500 }}>
              💾 Mod tempatan — data disimpan dalam peranti ini sahaja
            </span>
          </div>
        )}
      </header>

      <main className="max-w-lg mx-auto px-5 py-6 flex flex-col gap-6">
        {/* Daily Stats */}
        <section>
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 12 }}>
            ULASAN HARI INI
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Diuji', value: stats.tested, color: 'var(--accent)' },
              { label: 'Ingat', value: stats.remembered, color: 'var(--success)' },
              { label: 'Perlu Review', value: stats.needReview, color: 'var(--danger)' },
            ].map(s => (
              <div key={s.label} className="rounded-xl p-4 text-center"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 28, fontWeight: 800, color: s.color, lineHeight: 1 }}>
                  {loading ? '—' : s.value}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4, fontWeight: 500 }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Overdue badge */}
        {!loading && overdue.length > 0 && (
          <Link href="/test"
            className="flex items-center gap-3 px-4 py-3 rounded-xl"
            style={{ background: 'var(--danger-light)', border: '1px solid var(--danger)30', textDecoration: 'none' }}>
            <span style={{ fontSize: 18 }}>⏰</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--danger)' }}>
                {overdue.length} ayat perlu diulang hari ini
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Berdasarkan jadual ulangkaji pintar
              </div>
            </div>
            <span style={{ marginLeft: 'auto', color: 'var(--danger)' }}>→</span>
          </Link>
        )}

        {/* CTAs */}
        <section className="flex flex-col gap-3">
          <Link href="/test"
            className="w-full py-5 rounded-2xl text-center font-bold text-lg block"
            style={{ background: 'var(--accent)', color: '#fff', textDecoration: 'none' }}>
            ▶ MULA UJIAN RAWAK
          </Link>
          <button onClick={() => setShowAdd(true)}
            className="w-full py-4 rounded-2xl font-semibold text-base"
            style={{ background: 'var(--bg-card)', color: 'var(--accent)', border: '1.5px solid var(--accent)' }}>
            + Tambah Ayat
          </button>
        </section>

        {/* Weakest / empty state */}
        {!loading && (
          <section>
            <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 12 }}>
              PERLU PERHATIAN
            </div>
            {weakest.length === 0 ? (
              <div className="rounded-xl p-5 text-center"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                {ayat.length === 0 ? (
                  <div>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 12 }}>
                      Belum ada ayat. Mula tambah untuk diuji.
                    </p>
                    <button onClick={() => setShowAdd(true)}
                      className="px-5 py-2 rounded-lg text-sm font-semibold"
                      style={{ background: 'var(--accent)', color: '#fff' }}>
                      + Tambah Ayat Pertama
                    </button>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                    🟢 Semua ayat dalam keadaan baik!
                  </p>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {weakest.map(a => {
                  const st = getRecallStatus(a.recallScore, a.attempts);
                  return (
                    <Link key={a.id} href={`/ayat/${a.id}`}
                      className="flex items-center gap-3 rounded-xl px-4 py-3"
                      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', textDecoration: 'none' }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', minWidth: 56 }}>
                        {a.reference}
                      </span>
                      <span style={{ flex: 1, fontSize: 13, color: 'var(--text-secondary)' }}>
                        {a.theme || '—'}
                      </span>
                      {a.nextReview && new Date(a.nextReview) <= new Date() && (
                        <span style={{ fontSize: 10, color: 'var(--danger)', fontWeight: 600 }}>DUE</span>
                      )}
                      <span style={{ fontSize: 16 }}>{st.dot}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {ayat.length > 0 && (
          <div style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'center' }}>
            {ayat.length} ayat dalam koleksi
          </div>
        )}
      </main>

      <BottomNav />
      {showAdd && <AddAyahModal onAdd={addAyahCodes} onClose={() => setShowAdd(false)} />}
      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} onDataChange={reload}
          profile={profile} onSignOut={signOut} isCloud={state === 'authenticated'} />
      )}
    </div>
  );
}
