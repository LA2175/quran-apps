'use client';
import { useState, useEffect, useCallback } from 'react';
import { BottomNav } from '@/components/bottom-nav';
import { RecallButtons } from '@/components/recall-buttons';
import { AddAyahModal } from '@/components/add-ayah-modal';
import { EmptyState } from '@/components/empty-state';
import { useAyat } from '@/lib/use-ayat';
import { selectNextAyah, filterAyatForTest, recordRecall, getAllThemes } from '@/lib/recall-engine';
import { Ayah, RecallGrade, FilterOption } from '@/lib/types';

type Phase = 'setup' | 'recall' | 'reveal' | 'done';

export default function TestPage() {
  const { ayat, loading, addAyahCodes, updateAyah } = useAyat();
  const [phase, setPhase] = useState<Phase>('setup');
  const [current, setCurrent] = useState<Ayah | null>(null);
  const [lastId, setLastId] = useState<string | undefined>();
  const [filter, setFilter] = useState<FilterOption>('all');
  const [theme, setTheme] = useState('all');
  const [sessionStats, setSessionStats] = useState({ tested: 0, remembered: 0 });
  const [showAdd, setShowAdd] = useState(false);
  const [grading, setGrading] = useState(false);

  const themes = getAllThemes(ayat);

  const getPool = useCallback(() => {
    return filterAyatForTest(ayat, filter, theme === 'all' ? undefined : theme);
  }, [ayat, filter, theme]);

  const startNext = useCallback(() => {
    const pool = getPool();
    const next = selectNextAyah(pool, lastId);
    if (!next) { setPhase('done'); return; }
    setCurrent(next);
    setLastId(next.id);
    setPhase('recall');
  }, [getPool, lastId]);

  const handleReveal = () => setPhase('reveal');

  const handleGrade = async (grade: RecallGrade) => {
    if (!current || grading) return;
    setGrading(true);
    const updated = await recordRecall(current, grade);
    updateAyah(updated);
    setSessionStats(s => ({
      tested: s.tested + 1,
      remembered: grade === 'ingat' ? s.remembered + 1 : s.remembered,
    }));
    // Brief pause before next
    setTimeout(() => {
      setGrading(false);
      startNext();
    }, 200);
  };

  const handleStart = () => {
    setSessionStats({ tested: 0, remembered: 0 });
    startNext();
  };

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Memuatkan...</div>
        <BottomNav />
      </div>
    );
  }

  if (ayat.length === 0) {
    return (
      <div className="min-h-dvh safe-bottom" style={{ background: 'var(--bg)' }}>
        <div className="max-w-lg mx-auto pt-16">
          <EmptyState
            title="Belum ada ayat"
            message="Tambah ayat terlebih dahulu sebelum memulakan ujian."
            action={{ label: '+ Tambah Ayat', onClick: () => setShowAdd(true) }}
          />
        </div>
        <BottomNav />
        {showAdd && <AddAyahModal onAdd={addAyahCodes} onClose={() => setShowAdd(false)} />}
      </div>
    );
  }

  // SETUP SCREEN
  if (phase === 'setup') {
    const pool = getPool();
    return (
      <div className="min-h-dvh safe-bottom" style={{ background: 'var(--bg)' }}>
        <header className="px-5 pt-12 pb-4 sticky top-0 z-10"
          style={{ background: 'var(--bg)', borderBottom: '1px solid var(--border)' }}>
          <div className="max-w-lg mx-auto">
            <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>Ujian</h1>
          </div>
        </header>
        <main className="max-w-lg mx-auto px-5 py-6 flex flex-col gap-6">
          {/* Filter */}
          <section>
            <div className="text-xs font-semibold mb-3 tracking-wider" style={{ color: 'var(--text-muted)', letterSpacing: '0.1em' }}>
              PILIHAN UJIAN
            </div>
            <div className="flex flex-col gap-2">
              {([
                { val: 'all', label: 'Semua Ayat' },
                { val: 'review', label: 'Perlu Review Sahaja' },
              ] as { val: FilterOption; label: string }[]).map(f => (
                <button key={f.val} onClick={() => setFilter(f.val)}
                  className="w-full py-3 px-4 rounded-xl text-left text-sm font-medium flex items-center gap-3"
                  style={{
                    background: filter === f.val ? 'var(--accent)' : 'var(--bg-card)',
                    color: filter === f.val ? '#fff' : 'var(--text-primary)',
                    border: `1.5px solid ${filter === f.val ? 'var(--accent)' : 'var(--border)'}`,
                  }}>
                  <span style={{ fontSize: 16 }}>{filter === f.val ? '●' : '○'}</span>
                  {f.label}
                </button>
              ))}
            </div>
          </section>

          {/* Theme filter */}
          {themes.length > 0 && (
            <section>
              <div className="text-xs font-semibold mb-3 tracking-wider" style={{ color: 'var(--text-muted)', letterSpacing: '0.1em' }}>
                TEMA
              </div>
              <div className="flex flex-wrap gap-2">
                {['all', ...themes].map(t => (
                  <button key={t} onClick={() => setTheme(t)}
                    className="px-4 py-2 rounded-full text-sm font-medium"
                    style={{
                      background: theme === t ? 'var(--accent)' : 'var(--bg-card)',
                      color: theme === t ? '#fff' : 'var(--text-secondary)',
                      border: `1.5px solid ${theme === t ? 'var(--accent)' : 'var(--border)'}`,
                    }}>
                    {t === 'all' ? 'Semua Tema' : t}
                  </button>
                ))}
              </div>
            </section>
          )}

          <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center' }}>
            {pool.length} ayat dalam kolam ujian
          </div>

          <button onClick={handleStart} disabled={pool.length === 0}
            className="w-full py-5 rounded-2xl font-bold text-lg"
            style={{
              background: pool.length === 0 ? 'var(--border)' : 'var(--accent)',
              color: pool.length === 0 ? 'var(--text-muted)' : '#fff',
            }}>
            ▶ MULA UJIAN
          </button>
        </main>
        <BottomNav />
      </div>
    );
  }

  // DONE SCREEN
  if (phase === 'done') {
    return (
      <div className="min-h-dvh safe-bottom flex flex-col" style={{ background: 'var(--bg)' }}>
        <main className="flex-1 flex flex-col items-center justify-center px-5 text-center gap-6">
          <div style={{ fontSize: 56 }}>✅</div>
          <div>
            <h2 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>
              Sesi Selesai
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>
              {sessionStats.tested} ayat diuji · {sessionStats.remembered} diingati
            </p>
          </div>
          <div className="flex flex-col gap-3 w-full max-w-xs">
            <button onClick={() => { setPhase('setup'); setLastId(undefined); }}
              className="w-full py-4 rounded-2xl font-semibold"
              style={{ background: 'var(--accent)', color: '#fff' }}>
              Uji Lagi
            </button>
          </div>
        </main>
        <BottomNav />
      </div>
    );
  }

  // RECALL SCREEN
  if (phase === 'recall' && current) {
    return (
      <div className="min-h-dvh safe-bottom flex flex-col" style={{ background: 'var(--bg)' }}>
        {/* Top bar */}
        <div className="px-5 pt-12 pb-3 flex items-center justify-between max-w-lg mx-auto w-full">
          <button onClick={() => setPhase('setup')}
            style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500 }}>
            ← Berhenti
          </button>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {sessionStats.tested} diuji sesi ini
          </div>
        </div>

        {/* Main recall card */}
        <main className="flex-1 flex flex-col items-center justify-center px-5 max-w-lg mx-auto w-full">
          <div className="w-full text-center">
            <div style={{ fontSize: 12, letterSpacing: '0.15em', color: 'var(--gold)', fontWeight: 600, marginBottom: 24 }}>
              AYAT RAWAK
            </div>
            <div style={{
              fontSize: 52,
              fontWeight: 900,
              color: 'var(--text-primary)',
              letterSpacing: '-0.02em',
              fontVariantNumeric: 'tabular-nums',
              marginBottom: 12,
            }}>
              {current.reference}
            </div>
            {current.theme && (
              <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 32 }}>
                {current.theme}
              </div>
            )}
            <div style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 40 }}>
              Cuba ingat semula ayat ini...
            </div>
          </div>
        </main>

        {/* Reveal button */}
        <div className="px-5 pb-6 max-w-lg mx-auto w-full">
          <button onClick={handleReveal}
            className="w-full py-5 rounded-2xl font-bold text-lg"
            style={{ background: 'var(--accent)', color: '#fff', letterSpacing: '0.05em' }}>
            DEDAH AYAT
          </button>
        </div>

        <BottomNav />
      </div>
    );
  }

  // REVEAL SCREEN
  if (phase === 'reveal' && current) {
    return (
      <div className="min-h-dvh safe-bottom" style={{ background: 'var(--bg)' }}>
        <div className="px-5 pt-12 pb-3 flex items-center justify-between max-w-lg mx-auto sticky top-0 z-10"
          style={{ background: 'var(--bg)' }}>
          <button onClick={() => setPhase('recall')}
            style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500 }}>
            ← Kembali
          </button>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
            {current.reference}
          </div>
        </div>

        <main className="max-w-lg mx-auto px-5 py-4 flex flex-col gap-6">
          {/* Arabic */}
          <div className="rounded-2xl p-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            {current.arabicText ? (
              <p className="arabic-text" style={{ fontSize: 26, color: 'var(--text-primary)' }}>
                {current.arabicText}
              </p>
            ) : (
              <p style={{ color: 'var(--text-muted)', fontSize: 14, textAlign: 'center', padding: '20px 0' }}>
                Teks Arab sedang dimuatkan...
              </p>
            )}
          </div>

          {/* Translation */}
          {current.translation && (
            <div>
              <div style={{ fontSize: 11, letterSpacing: '0.1em', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 8 }}>
                MAKSUD
              </div>
              <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                {current.translation}
              </p>
            </div>
          )}

          {/* Context */}
          {current.context && (
            <div className="rounded-xl p-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 11, letterSpacing: '0.1em', color: 'var(--gold)', fontWeight: 600, marginBottom: 8 }}>
                KONTEKS
              </div>
              <p style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.7 }}>
                {current.context}
              </p>
            </div>
          )}

          {/* Tadabbur */}
          {current.tadabbur && (
            <div className="rounded-xl p-4" style={{ background: 'var(--accent-light)', border: '1px solid var(--accent)20' }}>
              <div style={{ fontSize: 11, letterSpacing: '0.1em', color: 'var(--accent)', fontWeight: 600, marginBottom: 8 }}>
                TADABBUR AKU · <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 0 }}>nota peribadi</span>
              </div>
              <p style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.7, fontStyle: 'italic' }}>
                {current.tadabbur}
              </p>
            </div>
          )}

          {/* Why saved */}
          {current.whySaved && (
            <div>
              <div style={{ fontSize: 11, letterSpacing: '0.1em', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 8 }}>
                KENAPA AKU SIMPAN
              </div>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                {current.whySaved}
              </p>
            </div>
          )}

          {/* Grade */}
          <div>
            <div style={{ fontSize: 11, letterSpacing: '0.1em', color: 'var(--text-muted)', fontWeight: 600, marginBottom: 12, textAlign: 'center' }}>
              BAGAIMANA INGATAN ANDA?
            </div>
            <RecallButtons onGrade={handleGrade} disabled={grading} />
          </div>

          <div style={{ height: 8 }} />
        </main>

        <BottomNav />
      </div>
    );
  }

  return null;
}
