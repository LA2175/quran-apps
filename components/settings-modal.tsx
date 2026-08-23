'use client';
import { useState, useRef } from 'react';
import { exportData, importData, clearAllData } from '@/lib/storage';
import { UserProfile } from '@/lib/types';

interface Props {
  onClose: () => void;
  onDataChange: () => void;
  profile?: UserProfile | null;
  onSignOut?: () => void;
  isCloud?: boolean;
}

export function SettingsModal({ onClose, onDataChange, profile, onSignOut, isCloud }: Props) {
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    const json = await exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qtt-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg({ type: 'success', text: 'Data berjaya dieksport.' });
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = await importData(text);
    setMsg({ type: result.success ? 'success' : 'error', text: result.message });
    if (result.success) { onDataChange(); setTimeout(onClose, 1500); }
    e.target.value = '';
  };

  const handleClear = async () => {
    if (!confirmClear) { setConfirmClear(true); return; }
    await clearAllData();
    onDataChange();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.5)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-md rounded-2xl p-6 shadow-2xl" style={{ background: 'var(--bg-elevated)' }}>
        <div className="flex items-center justify-between mb-5">
          <h2 style={{ fontWeight: 700, fontSize: 18, color: 'var(--text-primary)' }}>Tetapan</h2>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full"
            style={{ background: 'var(--border)', color: 'var(--text-secondary)' }}>✕</button>
        </div>

        {/* Profile info */}
        {profile && (
          <div className="rounded-xl p-4 mb-4 flex items-center gap-3"
            style={{ background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg"
              style={{ background: 'var(--accent)', color: '#fff' }}>
              {profile.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>{profile.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {profile.email} · <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{profile.role}</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {!isCloud && (
            <>
              <button onClick={handleExport}
                className="w-full py-4 rounded-xl text-sm font-semibold flex items-center gap-3 px-4"
                style={{ background: 'var(--bg)', border: '1.5px solid var(--border)', color: 'var(--text-primary)' }}>
                <span style={{ fontSize: 20 }}>📤</span>
                <div className="text-left">
                  <div style={{ fontWeight: 600 }}>Eksport Data</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Simpan semua ayat ke fail JSON</div>
                </div>
              </button>
              <button onClick={() => fileRef.current?.click()}
                className="w-full py-4 rounded-xl text-sm font-semibold flex items-center gap-3 px-4"
                style={{ background: 'var(--bg)', border: '1.5px solid var(--border)', color: 'var(--text-primary)' }}>
                <span style={{ fontSize: 20 }}>📥</span>
                <div className="text-left">
                  <div style={{ fontWeight: 600 }}>Import Data</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Ganti data dengan fail backup</div>
                </div>
              </button>
              <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
              <button onClick={handleClear}
                className="w-full py-4 rounded-xl text-sm font-semibold flex items-center gap-3 px-4"
                style={{ background: confirmClear ? 'var(--danger-light)' : 'var(--bg)', border: `1.5px solid ${confirmClear ? 'var(--danger)' : 'var(--border)'}`, color: confirmClear ? 'var(--danger)' : 'var(--text-secondary)' }}>
                <span style={{ fontSize: 20 }}>🗑️</span>
                <div className="text-left">
                  <div style={{ fontWeight: 600 }}>{confirmClear ? 'Tekan lagi untuk confirm' : 'Padam Semua Data'}</div>
                  <div style={{ fontSize: 12 }}>{confirmClear ? 'Tidak boleh dibatalkan' : 'Buang semua ayat tempatan'}</div>
                </div>
              </button>
            </>
          )}

          {isCloud && (
            <div className="rounded-xl p-4" style={{ background: 'var(--success-light)', border: '1px solid #15803D30' }}>
              <p style={{ fontSize: 13, color: 'var(--success)', fontWeight: 500 }}>
                ☁️ Data anda disimpan selamat di cloud. Boleh akses dari mana-mana peranti.
              </p>
            </div>
          )}

          {onSignOut && profile && (
            <button onClick={onSignOut}
              className="w-full py-4 rounded-xl text-sm font-semibold flex items-center gap-3 px-4"
              style={{ background: 'var(--bg)', border: '1.5px solid var(--border)', color: 'var(--text-secondary)' }}>
              <span style={{ fontSize: 20 }}>🚪</span>
              <div style={{ fontWeight: 600 }}>Log Keluar</div>
            </button>
          )}
        </div>

        {msg && (
          <div className="mt-4 rounded-lg px-4 py-3 text-sm"
            style={{ background: msg.type === 'success' ? 'var(--success-light)' : 'var(--danger-light)', color: msg.type === 'success' ? 'var(--success)' : 'var(--danger)' }}>
            {msg.text}
          </div>
        )}
      </div>
    </div>
  );
}
