'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { BottomNav } from '@/components/bottom-nav';
import { useAuth } from '@/lib/use-auth';
import { createGroup, joinGroupByCode, getGroupInfo, updateProfile, getGroupMemberProgress } from '@/lib/cloud-storage';
import { GroupInfo, MemberProgress } from '@/lib/types';
import { isSupabaseConfigured } from '@/lib/supabase/client';

export default function KumpulanPage() {
  const router = useRouter();
  const { state, user, profile, refreshProfile } = useAuth();
  const [group, setGroup] = useState<GroupInfo | null>(null);
  const [members, setMembers] = useState<MemberProgress[]>([]);
  const [loadingGroup, setLoadingGroup] = useState(false);

  // Forms
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (state === 'unauthenticated') router.push('/login');
  }, [state, router]);

  useEffect(() => {
    if (profile?.groupId) {
      setLoadingGroup(true);
      getGroupInfo(profile.groupId).then(g => {
        setGroup(g);
        setLoadingGroup(false);
      });
      if (profile.role === 'teacher' || profile.role === 'admin') {
        getGroupMemberProgress(profile.groupId).then(setMembers);
      }
    }
  }, [profile]);

  if (state === 'loading') {
    return (
      <div className="min-h-dvh flex items-center justify-center" style={{ background: 'var(--bg)' }}>
        <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Memuatkan...</div>
        <BottomNav />
      </div>
    );
  }

  if (!isSupabaseConfigured()) {
    return (
      <div className="min-h-dvh safe-bottom" style={{ background: 'var(--bg)' }}>
        <div className="max-w-lg mx-auto px-5 py-16 text-center flex flex-col gap-4 items-center">
          <div style={{ fontSize: 48 }}>🔒</div>
          <h2 style={{ fontWeight: 800, fontSize: 18, color: 'var(--text-primary)' }}>Ciri Kumpulan</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
            Konfigurasi Supabase diperlukan untuk ciri kumpulan. Lihat <code>.env.example</code> untuk setup.
          </p>
        </div>
        <BottomNav />
      </div>
    );
  }

  const handleCreateGroup = async () => {
    if (!newGroupName.trim() || !user) return;
    setMsg(null);
    const result = await createGroup(newGroupName, newGroupDesc, user.id);
    if (result) {
      setMsg({ type: 'success', text: `Kumpulan "${result.name}" berjaya dicipta! Kod: ${result.inviteCode}` });
      await refreshProfile();
      setGroup(result);
      setNewGroupName(''); setNewGroupDesc('');
    } else {
      setMsg({ type: 'error', text: 'Gagal mencipta kumpulan. Cuba lagi.' });
    }
  };

  const handleJoinGroup = async () => {
    if (!inviteCode.trim() || !user) return;
    setMsg(null);
    const result = await joinGroupByCode(inviteCode.trim(), user.id);
    setMsg({ type: result.success ? 'success' : 'error', text: result.message });
    if (result.success) {
      await refreshProfile();
      setInviteCode('');
    }
  };

  const copyCode = () => {
    if (!group) return;
    navigator.clipboard.writeText(group.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isTeacher = profile?.role === 'teacher' || profile?.role === 'admin';

  return (
    <div className="min-h-dvh safe-bottom" style={{ background: 'var(--bg)' }}>
      <header className="sticky top-0 z-40 px-5 pt-12 pb-4"
        style={{ background: 'var(--bg)', borderBottom: '1px solid var(--border)' }}>
        <div className="max-w-lg mx-auto">
          <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>Kumpulan</h1>
          {profile && (
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
              {profile.name} · <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{profile.role}</span>
            </p>
          )}
        </div>
      </header>

      <main className="max-w-lg mx-auto px-5 py-5 flex flex-col gap-6">
        {msg && (
          <div className="rounded-xl px-4 py-3 text-sm"
            style={{ background: msg.type === 'success' ? 'var(--success-light)' : 'var(--danger-light)', color: msg.type === 'success' ? 'var(--success)' : 'var(--danger)' }}>
            {msg.text}
          </div>
        )}

        {/* Current Group */}
        {group && (
          <section className="rounded-2xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.1em', marginBottom: 8 }}>
              KUMPULAN SEMASA
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>
              {group.name}
            </div>
            {group.description && (
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 12 }}>{group.description}</p>
            )}
            <div className="flex items-center gap-3 mt-4 p-3 rounded-xl" style={{ background: 'var(--bg)' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>KOD JEMPUTAN</div>
                <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--accent)', letterSpacing: '0.15em' }}>
                  {group.inviteCode}
                </div>
              </div>
              <button onClick={copyCode}
                className="px-4 py-2 rounded-xl text-sm font-semibold"
                style={{ background: copied ? 'var(--success)' : 'var(--accent)', color: '#fff' }}>
                {copied ? '✓ Disalin' : 'Salin'}
              </button>
            </div>
            {isTeacher && (
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
                Kongsi kod ini kepada ahli untuk sertai kumpulan.
              </p>
            )}
          </section>
        )}

        {/* Teacher Dashboard: Member Progress */}
        {isTeacher && members.length > 0 && (
          <section>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.1em', marginBottom: 12 }}>
              KEMAJUAN AHLI — {members.length} orang
            </div>
            <div className="flex flex-col gap-2">
              {members.map(m => (
                <div key={m.userId} className="rounded-xl p-4"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>{m.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{m.role}</div>
                    </div>
                    <div className="text-right">
                      <div style={{ fontSize: 13, color: 'var(--warning)', fontWeight: 700 }}>
                        🔥 {m.streak} hari
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.totalAyat} ayat</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: 'Diuji hari ini', val: m.tested, color: 'var(--accent)' },
                      { label: 'Ingat', val: m.remembered, color: 'var(--success)' },
                      { label: 'Perlu review', val: m.needReview, color: m.needReview > 0 ? 'var(--danger)' : 'var(--text-muted)' },
                    ].map(s => (
                      <div key={s.label} className="text-center p-2 rounded-lg" style={{ background: 'var(--bg)' }}>
                        <div style={{ fontSize: 20, fontWeight: 800, color: s.color }}>{s.val}</div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.3 }}>{s.label}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* No group yet */}
        {!group && !loadingGroup && (
          <>
            {/* Create Group (teacher/admin) */}
            <section className="rounded-2xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12 }}>
                Cipta Kumpulan Baru
              </div>
              <div className="flex flex-col gap-3">
                <input value={newGroupName} onChange={e => setNewGroupName(e.target.value)}
                  placeholder="Nama kumpulan (cth: YOSH Egypt)"
                  className="w-full px-4 py-3 rounded-xl text-sm"
                  style={{ background: 'var(--bg)', border: '1.5px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }} />
                <input value={newGroupDesc} onChange={e => setNewGroupDesc(e.target.value)}
                  placeholder="Penerangan (pilihan)"
                  className="w-full px-4 py-3 rounded-xl text-sm"
                  style={{ background: 'var(--bg)', border: '1.5px solid var(--border)', color: 'var(--text-primary)', outline: 'none' }} />
                <button onClick={handleCreateGroup} disabled={!newGroupName.trim()}
                  className="w-full py-3 rounded-xl text-sm font-semibold"
                  style={{ background: newGroupName.trim() ? 'var(--accent)' : 'var(--border)', color: newGroupName.trim() ? '#fff' : 'var(--text-muted)' }}>
                  Cipta Kumpulan
                </button>
              </div>
            </section>

            {/* Join Group */}
            <section className="rounded-2xl p-5" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12 }}>
                Sertai Kumpulan
              </div>
              <div className="flex gap-2">
                <input value={inviteCode} onChange={e => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Kod jemputan (cth: AB12CD)"
                  maxLength={8}
                  className="flex-1 px-4 py-3 rounded-xl text-sm"
                  style={{ background: 'var(--bg)', border: '1.5px solid var(--border)', color: 'var(--text-primary)', outline: 'none', letterSpacing: '0.15em', fontWeight: 700 }} />
                <button onClick={handleJoinGroup} disabled={inviteCode.length < 6}
                  className="px-5 py-3 rounded-xl text-sm font-semibold"
                  style={{ background: inviteCode.length >= 6 ? 'var(--accent)' : 'var(--border)', color: inviteCode.length >= 6 ? '#fff' : 'var(--text-muted)' }}>
                  Sertai
                </button>
              </div>
            </section>
          </>
        )}
      </main>
      <BottomNav />
    </div>
  );
}
