'use client';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { BottomNav } from '@/components/bottom-nav';
import { AddAyahModal } from '@/components/add-ayah-modal';
import { EmptyState } from '@/components/empty-state';
import { AyahCard } from '@/components/ayah-card';
import { useAyat } from '@/lib/use-ayat';
import { getRecallStatus } from '@/lib/recall-engine';
import { SortOption } from '@/lib/types';

const SORT_OPTIONS: { val: SortOption; label: string }[] = [
  { val: 'recent', label: 'Terbaru' },
  { val: 'surah', label: 'Surah' },
  { val: 'weakest', label: 'Paling Lemah' },
  { val: 'tested', label: 'Baru Diuji' },
];

export default function AyatPage() {
  const { ayat, loading, addAyahCodes } = useAyat();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('recent');
  const [showAdd, setShowAdd] = useState(false);

  const filtered = useMemo(() => {
    let list = [...ayat];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(a =>
        a.reference.toLowerCase().includes(q) ||
        a.theme?.toLowerCase().includes(q) ||
        a.context?.toLowerCase().includes(q) ||
        a.tadabbur?.toLowerCase().includes(q) ||
        a.whySaved?.toLowerCase().includes(q) ||
        a.translation?.toLowerCase().includes(q) ||
        a.tags?.some(t => t.toLowerCase().includes(q))
      );
    }

    switch (sort) {
      case 'surah':
        list.sort((a, b) => a.surahNumber - b.surahNumber || a.ayahNumber - b.ayahNumber);
        break;
      case 'weakest':
        list.sort((a, b) => {
          if (a.attempts === 0 && b.attempts === 0) return 0;
          if (a.attempts === 0) return 1;
          if (b.attempts === 0) return -1;
          return a.recallScore - b.recallScore;
        });
        break;
      case 'tested':
        list.sort((a, b) => {
          if (!a.lastTested && !b.lastTested) return 0;
          if (!a.lastTested) return 1;
          if (!b.lastTested) return -1;
          return new Date(b.lastTested).getTime() - new Date(a.lastTested).getTime();
        });
        break;
      default: // recent
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return list;
  }, [ayat, search, sort]);

  return (
    <div className="min-h-dvh safe-bottom" style={{ background: 'var(--bg)' }}>
      <header className="sticky top-0 z-40 px-5 pt-12 pb-3"
        style={{ background: 'var(--bg)', borderBottom: '1px solid var(--border)' }}>
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
              Ayat Saya
              {ayat.length > 0 && (
                <span style={{ fontSize: 14, fontWeight: 400, color: 'var(--text-muted)', marginLeft: 8 }}>
                  {ayat.length}
                </span>
              )}
            </h1>
            <button onClick={() => setShowAdd(true)}
              className="px-4 py-2 rounded-xl text-sm font-semibold"
              style={{ background: 'var(--accent)', color: '#fff' }}>
              + Tambah
            </button>
          </div>

          {/* Search */}
          <div className="relative mb-3">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="2">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Cari ayat, tema, tadabbur..."
              className="w-full pl-9 pr-4 py-3 rounded-xl text-sm"
              style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }} />
          </div>

          {/* Sort */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {SORT_OPTIONS.map(o => (
              <button key={o.val} onClick={() => setSort(o.val)}
                className="px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap"
                style={{
                  background: sort === o.val ? 'var(--accent)' : 'var(--bg-card)',
                  color: sort === o.val ? '#fff' : 'var(--text-secondary)',
                  border: `1px solid ${sort === o.val ? 'var(--accent)' : 'var(--border)'}`,
                }}>
                {o.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-5 py-4">
        {loading ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', paddingTop: 60, fontSize: 14 }}>
            Memuatkan...
          </div>
        ) : ayat.length === 0 ? (
          <EmptyState
            title="Koleksi kosong"
            message="Tambah ayat-ayat yang anda mahu hafal dan ulang kaji."
            action={{ label: '+ Tambah Ayat Pertama', onClick: () => setShowAdd(true) }}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="Tiada hasil"
            message={`Tiada ayat yang sepadan dengan "${search}".`}
          />
        ) : (
          <div className="flex flex-col gap-2">
            {filtered.map(a => (
              <AyahCard key={a.id} ayah={a} />
            ))}
          </div>
        )}
      </main>

      <BottomNav />
      {showAdd && <AddAyahModal onAdd={addAyahCodes} onClose={() => setShowAdd(false)} />}
    </div>
  );
}
