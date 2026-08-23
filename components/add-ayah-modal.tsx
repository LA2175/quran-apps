'use client';
import { useState, useRef, useEffect } from 'react';

interface Props {
  onAdd: (codes: string) => Promise<{ added: number; errors: string[] }>;
  onClose: () => void;
}

export function AddAyahModal({ onAdd, onClose }: Props) {
  const [input, setInput] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { textareaRef.current?.focus(); }, []);

  const handleAdd = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setStatus(null);
    const { added, errors } = await onAdd(input);
    setLoading(false);
    if (added > 0) {
      setStatus({ type: 'success', msg: `${added} ayat ditambah! Teks Al-Quran sedang dimuatkan...` });
      setTimeout(onClose, 1800);
    } else {
      setStatus({ type: 'error', msg: errors[0] || 'Tiada ayat berjaya ditambah.' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.5)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md rounded-2xl p-6 shadow-2xl"
        style={{ background: 'var(--bg-elevated)' }}>
        <div className="flex items-center justify-between mb-5">
          <h2 style={{ color: 'var(--text-primary)', fontSize: 18, fontWeight: 700 }}>
            Tambah Ayat
          </h2>
          <button onClick={onClose} aria-label="Tutup"
            className="w-8 h-8 flex items-center justify-center rounded-full"
            style={{ background: 'var(--border)', color: 'var(--text-secondary)' }}>
            ✕
          </button>
        </div>

        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 12 }}>
          Masukkan kod ayat — satu baris atau dipisah koma.
        </p>
        <div className="rounded-lg mb-2 overflow-hidden" style={{ border: '1.5px solid var(--border)', background: 'var(--bg)' }}>
          <div className="px-3 py-1" style={{ borderBottom: '1px solid var(--border)', fontSize: 11, color: 'var(--text-muted)' }}>
            Contoh: 2:153 &nbsp;•&nbsp; 3:139 &nbsp;•&nbsp; 18:13 &nbsp;•&nbsp; 67:1-5
          </div>
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={'2:153\n3:139\n18:13'}
            rows={5}
            className="w-full p-3 resize-none bg-transparent"
            style={{ color: 'var(--text-primary)', fontSize: 15, fontFamily: 'monospace', outline: 'none' }}
            onKeyDown={e => e.key === 'Enter' && e.ctrlKey && handleAdd()}
          />
        </div>

        {status && (
          <div className="rounded-lg px-4 py-3 mb-3 text-sm"
            style={{
              background: status.type === 'success' ? 'var(--success-light)' : 'var(--danger-light)',
              color: status.type === 'success' ? 'var(--success)' : 'var(--danger)',
            }}>
            {status.msg}
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 rounded-xl text-sm font-medium"
            style={{ background: 'var(--border)', color: 'var(--text-secondary)' }}>
            Batal
          </button>
          <button onClick={handleAdd} disabled={loading || !input.trim()}
            className="flex-1 py-3 rounded-xl text-sm font-semibold"
            style={{
              background: loading || !input.trim() ? 'var(--border)' : 'var(--accent)',
              color: loading || !input.trim() ? 'var(--text-muted)' : '#fff',
            }}>
            {loading ? 'Menambah...' : 'Tambah'}
          </button>
        </div>
      </div>
    </div>
  );
}
