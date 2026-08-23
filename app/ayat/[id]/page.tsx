'use client';
import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { BottomNav } from '@/components/bottom-nav';
import { useAyat } from '@/lib/use-ayat';
import { useAuth } from '@/lib/use-auth';
import { getRecallStatus, getRecallPercent } from '@/lib/recall-engine';
import { Ayah } from '@/lib/types';

export default function AyahDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuth();
  const { ayat, loading, updateAyah, removeAyah } = useAyat(user?.id);
  const [ayah, setAyah] = useState<Ayah | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ theme: '', context: '', tadabbur: '', whySaved: '', tags: '' });
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!loading) {
      const found = ayat.find(a => a.id === id);
      if (found) {
        setAyah(found);
        setForm({ theme: found.theme || '', context: found.context || '', tadabbur: found.tadabbur || '', whySaved: found.whySaved || '', tags: found.tags?.join(', ') || '' });
      }
    }
  }, [ayat, id, loading]);

  const handleSave = async () => {
    if (!ayah) return;
    setSaving(true);
    const updated: Ayah = {
      ...ayah,
      theme: form.theme.trim() || undefined,
      context: form.context.trim() || undefined,
      tadabbur: form.tadabbur.trim() || undefined,
      whySaved: form.whySaved.trim() || undefined,
      tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
    };
    await updateAyah(updated);
    setAyah(updated);
    setSaving(false);
    setEditing(false);
  };

  const handleDelete = async () => {
    if (!ayah) return;
    if (!confirmDelete) { setConfirmDelete(true); return; }
    await removeAyah(ayah.id);
    router.push('/ayat');
  };

  if (loading) return (
    <div className="min-h-dvh flex items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Memuatkan...</div>
      <BottomNav />
    </div>
  );

  if (!ayah) return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 px-6" style={{ background: 'var(--bg)' }}>
      <div style={{ fontSize: 48 }}>🔍</div>
      <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>Ayat tidak ditemui.</p>
      <button onClick={() => router.back()} className="px-6 py-3 rounded-xl font-semibold text-sm" style={{ background: 'var(--accent)', color: '#fff' }}>Kembali</button>
      <BottomNav />
    </div>
  );

  const status = getRecallStatus(ayah.recallScore, ayah.attempts);
  const pct = getRecallPercent(ayah.recallScore);
  const isOverdue = ayah.nextReview && new Date(ayah.nextReview) <= new Date();

  const nextReviewLabel = () => {
    if (!ayah.nextReview) return null;
    const d = new Date(ayah.nextReview);
    const today = new Date(); today.setHours(0,0,0,0);
    const diff = Math.ceil((d.getTime() - today.getTime()) / (1000*60*60*24));
    if (diff <= 0) return 'Review hari ini';
    if (diff === 1) return 'Review esok';
    return `Review dalam ${diff} hari`;
  };

  return (
    <div className="min-h-dvh safe-bottom" style={{ background: 'var(--bg)' }}>
      <header className="sticky top-0 z-40 px-5 pt-12 pb-4"
        style={{ background: 'var(--bg)', borderBottom: '1px solid var(--border)' }}>
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <button onClick={() => router.back()} className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>← Kembali</button>
          <div className="flex items-center gap-2">
            <button onClick={() => editing ? setEditing(false) : setEditing(true)}
              className="px-4 py-2 rounded-xl text-sm font-semibold"
              style={{ background: editing ? 'var(--border)' : 'var(--accent)', color: editing ? 'var(--text-secondary)' : '#fff' }}>
              {editing ? 'Batal' : 'Edit'}
            </button>
            {editing && (
              <button onClick={handleSave} disabled={saving}
                className="px-4 py-2 rounded-xl text-sm font-semibold"
                style={{ background: saving ? 'var(--border)' : 'var(--success)', color: '#fff' }}>
                {saving ? '...' : 'Simpan'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-5 py-5 flex flex-col gap-6">
        {/* Reference + stats */}
        <div className="flex items-start justify-between">
          <div>
            <div style={{ fontSize: 42, fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
              {ayah.reference}
            </div>
            {ayah.theme && !editing && (
              <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>{ayah.theme}</div>
            )}
            {ayah.nextReview && (
              <div style={{ fontSize: 11, color: isOverdue ? 'var(--danger)' : 'var(--text-muted)', fontWeight: 600, marginTop: 4 }}>
                {isOverdue ? '⏰ ' : '📅 '}{nextReviewLabel()}
              </div>
            )}
          </div>
          <div className="text-right">
            <div style={{ fontSize: 20 }}>{status.dot}</div>
            {ayah.attempts > 0 && (
              <>
                <div style={{ fontSize: 22, fontWeight: 800, color: status.color, lineHeight: 1 }}>{pct}%</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ayah.attempts}× diuji</div>
              </>
            )}
          </div>
        </div>

        {/* Arabic */}
        <div className="rounded-2xl p-6" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
          {ayah.arabicText ? (
            <p className="arabic-text" style={{ fontSize: 24, color: 'var(--text-primary)' }}>{ayah.arabicText}</p>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: '12px 0' }}>Teks Arab belum dimuatkan</p>
          )}
        </div>

        {/* Translation */}
        {ayah.translation && (
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.1em', marginBottom: 8 }}>MAKSUD</div>
            <p style={{ fontSize: 15, color: 'var(--text-secondary)', lineHeight: 1.75 }}>{ayah.translation}</p>
          </div>
        )}

        {/* Edit / View mode */}
        {editing ? (
          <div className="flex flex-col gap-5">
            <FieldInput label="TEMA" value={form.theme} onChange={v => setForm(f => ({ ...f, theme: v }))} placeholder="cth: Sabar, Syabab..." />
            <FieldInput label="TAG" value={form.tags} onChange={v => setForm(f => ({ ...f, tags: v }))} placeholder="cth: sabar, ujian (pisah koma)" />
            <FieldTextarea label="KONTEKS" value={form.context} onChange={v => setForm(f => ({ ...f, context: v }))} placeholder="Latar belakang ayat ini..." />
            <div>
              <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600, letterSpacing: '0.1em', marginBottom: 8 }}>
                TADABBUR AKU · <span style={{ fontWeight: 400, textTransform: 'none' as const, letterSpacing: 0, fontSize: 11 }}>nota peribadi</span>
              </div>
              <textarea value={form.tadabbur} onChange={e => setForm(f => ({ ...f, tadabbur: e.target.value }))}
                placeholder="Pemahaman dan renungan peribadi..." rows={4}
                className="w-full p-3 rounded-xl resize-none text-sm"
                style={{ background: 'var(--accent-light)', border: '1.5px solid #2D6A4F30', color: 'var(--text-primary)', outline: 'none', lineHeight: 1.6 }} />
            </div>
            <FieldTextarea label="KENAPA AKU SIMPAN" value={form.whySaved} onChange={v => setForm(f => ({ ...f, whySaved: v }))} placeholder="Untuk taujih, usrah, atau konteks apa?" />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {ayah.context && (
              <div className="rounded-xl p-4" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 11, color: 'var(--gold)', fontWeight: 600, letterSpacing: '0.1em', marginBottom: 8 }}>KONTEKS</div>
                <p style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.75 }}>{ayah.context}</p>
              </div>
            )}
            {ayah.tadabbur && (
              <div className="rounded-xl p-4" style={{ background: 'var(--accent-light)', border: '1px solid #2D6A4F20' }}>
                <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600, letterSpacing: '0.1em', marginBottom: 8 }}>
                  TADABBUR AKU · <span style={{ fontWeight: 400, textTransform: 'none' as const, letterSpacing: 0 }}>nota peribadi</span>
                </div>
                <p style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.75, fontStyle: 'italic' }}>{ayah.tadabbur}</p>
              </div>
            )}
            {ayah.whySaved && (
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.1em', marginBottom: 8 }}>KENAPA AKU SIMPAN</div>
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.75 }}>{ayah.whySaved}</p>
              </div>
            )}
            {ayah.tags && ayah.tags.length > 0 && (
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.1em', marginBottom: 8 }}>TAG</div>
                <div className="flex flex-wrap gap-2">
                  {ayah.tags.map(t => (
                    <span key={t} className="px-3 py-1 rounded-full text-xs font-medium"
                      style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {!ayah.context && !ayah.tadabbur && !ayah.whySaved && (
              <div className="rounded-xl p-5 text-center" style={{ background: 'var(--bg-card)', border: '1.5px dashed var(--border)' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 12 }}>Tambah konteks dan tadabbur peribadi anda.</p>
                <button onClick={() => setEditing(true)} className="px-4 py-2 rounded-xl text-sm font-semibold" style={{ background: 'var(--accent)', color: '#fff' }}>
                  + Tambah Nota
                </button>
              </div>
            )}
          </div>
        )}

        {ayah.lastTested && (
          <div style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
            Terakhir diuji: {new Date(ayah.lastTested).toLocaleDateString('ms-MY', { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
        )}

        <button onClick={handleDelete}
          className="w-full py-3 rounded-xl text-sm font-medium"
          style={{ background: confirmDelete ? 'var(--danger-light)' : 'transparent', color: confirmDelete ? 'var(--danger)' : 'var(--text-muted)', border: `1px solid ${confirmDelete ? 'var(--danger)' : 'var(--border)'}` }}>
          {confirmDelete ? '⚠️ Tekan sekali lagi untuk padam' : 'Padam Ayat Ini'}
        </button>

        <div style={{ height: 8 }} />
      </main>
      <BottomNav />
    </div>
  );
}

function FieldInput({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.1em', marginBottom: 8 }}>{label}</div>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full px-4 py-3 rounded-xl text-sm"
        style={{ background: 'var(--bg-card)', border: '1.5px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }} />
    </div>
  );
}

function FieldTextarea({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.1em', marginBottom: 8 }}>{label}</div>
      <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={3}
        className="w-full p-3 rounded-xl resize-none text-sm"
        style={{ background: 'var(--bg-card)', border: '1.5px solid var(--border)', color: 'var(--text-primary)', outline: 'none', lineHeight: 1.6 }} />
    </div>
  );
}
