/* eslint-disable @typescript-eslint/no-explicit-any */
import { getClient } from './supabase/client';
import { Ayah, RecallGrade, UserProfile, GroupInfo, MemberProgress } from './types';
import { calcNextReview, calcNewConsecutiveIngat } from './recall-engine';
import { fetchVerseData } from './quran-api';

const sb = () => getClient();

function toAyah(ua: any, ayahRow: any): Ayah {
  return {
    id: ua.id,
    ayahDbId: ayahRow.id,
    reference: ayahRow.reference,
    surahNumber: ayahRow.surah_number,
    ayahNumber: ayahRow.ayah_number,
    arabicText: ayahRow.arabic_text || undefined,
    translation: ayahRow.translation || undefined,
    theme: ua.theme || undefined,
    context: ua.context || undefined,
    tadabbur: ua.tadabbur || undefined,
    whySaved: ua.why_saved || undefined,
    tags: ua.tags || [],
    recallScore: ua.recall_score,
    attempts: ua.attempts,
    consecutiveIngat: ua.consecutive_ingat,
    lastTested: ua.last_tested_at || undefined,
    nextReview: ua.next_review_at || undefined,
    createdAt: ua.created_at,
    updatedAt: ua.updated_at,
  };
}

export async function cloudGetAllAyat(): Promise<Ayah[]> {
  const { data, error } = await sb().from('user_ayat' as any)
    .select('*, ayat(*)')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return (data as any[]).map(ua => toAyah(ua, ua.ayat));
}

export async function cloudAddAyat(
  refs: Array<{ surah: number; ayah: number; reference: string }>,
  userId: string
): Promise<{ added: number; errors: string[] }> {
  const errors: string[] = [];
  let added = 0;

  for (const ref of refs) {
    const { data: ayahRow, error: e1 } = await sb().from('ayat' as any)
      .upsert({ reference: ref.reference, surah_number: ref.surah, ayah_number: ref.ayah } as any,
               { onConflict: 'reference' })
      .select().single();
    if (e1 || !ayahRow) { errors.push(`${ref.reference}: gagal disimpan`); continue; }

    const { error: e2 } = await sb().from('user_ayat' as any)
      .upsert({ user_id: userId, ayah_id: (ayahRow as any).id } as any,
               { onConflict: 'user_id,ayah_id', ignoreDuplicates: true });
    if (e2) { errors.push(`${ref.reference}: sudah ada`); continue; }

    added++;
    fetchVerseData(ref.surah, ref.ayah).then(async vd => {
      if (!vd) return;
      await sb().from('ayat' as any)
        .update({ arabic_text: vd.arabicText, translation: vd.translation } as any)
        .eq('id', (ayahRow as any).id);
    });
  }
  return { added, errors };
}

export async function cloudUpdateAyah(ayah: Ayah): Promise<void> {
  await sb().from('user_ayat' as any).update({
    theme: ayah.theme, context: ayah.context, tadabbur: ayah.tadabbur,
    why_saved: ayah.whySaved, tags: ayah.tags || [], updated_at: new Date().toISOString(),
  } as any).eq('id', ayah.id);
}

export async function cloudRecordRecall(ayah: Ayah, grade: RecallGrade, userId: string): Promise<Ayah> {
  const scoreMap: Record<RecallGrade, number> = { lupa: 0, 'teragak-agak': 1, ingat: 2 };
  const newScore = scoreMap[grade];
  const alpha = 0.4;
  const newAttempts = ayah.attempts + 1;
  const newRecall = ayah.attempts === 0 ? newScore : ayah.recallScore * (1 - alpha) + newScore * alpha;
  const newConsec = calcNewConsecutiveIngat(grade, ayah.consecutiveIngat || 0);
  const nextReview = calcNextReview(grade, newConsec);
  const now = new Date().toISOString();

  await sb().from('test_attempts' as any).insert({
    user_id: userId, user_ayah_id: ayah.id, grade, score: newScore,
  } as any);

  const update = {
    recall_score: Math.max(0, Math.min(2, newRecall)), attempts: newAttempts,
    consecutive_ingat: newConsec, last_tested_at: now,
    next_review_at: nextReview.toISOString(), updated_at: now,
  };
  await sb().from('user_ayat' as any).update(update as any).eq('id', ayah.id);

  return { ...ayah, recallScore: update.recall_score, attempts: newAttempts,
    consecutiveIngat: newConsec, lastTested: now, nextReview: nextReview.toISOString() };
}

export async function cloudDeleteAyah(id: string): Promise<void> {
  await sb().from('user_ayat' as any).delete().eq('id', id);
}

export async function getProfile(userId: string): Promise<UserProfile | null> {
  const { data } = await sb().from('profiles' as any).select('*').eq('id', userId).single();
  if (!data) return null;
  const d = data as any;
  return { id: d.id, name: d.name, email: d.email, role: d.role,
    groupId: d.group_id || undefined, streak: d.streak, lastActiveDate: d.last_active_date || undefined };
}

export async function updateProfile(userId: string, updates: any): Promise<void> {
  await sb().from('profiles' as any)
    .update({ ...updates, updated_at: new Date().toISOString() } as any)
    .eq('id', userId);
}

export async function createGroup(name: string, description: string, userId: string): Promise<GroupInfo | null> {
  const { data, error } = await sb().from('groups' as any)
    .insert({ name, description, created_by: userId } as any).select().single();
  if (error || !data) return null;
  const d = data as any;
  await sb().from('profiles' as any)
    .update({ group_id: d.id, role: 'teacher', updated_at: new Date().toISOString() } as any)
    .eq('id', userId);
  return { id: d.id, name: d.name, description: d.description || undefined,
    inviteCode: d.invite_code, createdBy: d.created_by || undefined };
}

export async function joinGroupByCode(code: string, userId: string): Promise<{ success: boolean; message: string }> {
  const { data: group } = await sb().from('groups' as any).select('*').eq('invite_code', code.toUpperCase()).single();
  if (!group) return { success: false, message: 'Kod kumpulan tidak ditemui.' };
  const g = group as any;
  await sb().from('profiles' as any)
    .update({ group_id: g.id, updated_at: new Date().toISOString() } as any)
    .eq('id', userId);
  return { success: true, message: `Berjaya sertai kumpulan "${g.name}"!` };
}

export async function getGroupInfo(groupId: string): Promise<GroupInfo | null> {
  const { data } = await sb().from('groups' as any).select('*').eq('id', groupId).single();
  if (!data) return null;
  const d = data as any;
  return { id: d.id, name: d.name, description: d.description || undefined,
    inviteCode: d.invite_code, createdBy: d.created_by || undefined };
}

export async function getGroupMemberProgress(groupId: string): Promise<MemberProgress[]> {
  const { data: members } = await sb().from('profiles' as any)
    .select('id, name, email, role, streak, last_active_date').eq('group_id', groupId);
  if (!members) return [];

  const today = new Date().toDateString();
  const results: MemberProgress[] = [];

  for (const m of members as any[]) {
    const { data: userAyat } = await sb().from('user_ayat' as any)
      .select('recall_score, attempts, last_tested_at, next_review_at').eq('user_id', m.id);
    const ua = (userAyat || []) as any[];
    const testedToday = ua.filter(a => a.last_tested_at && new Date(a.last_tested_at).toDateString() === today);
    const remembered = testedToday.filter(a => a.recall_score >= 1.5);
    const overdue = ua.filter(a => a.next_review_at && new Date(a.next_review_at) <= new Date());
    results.push({
      userId: m.id, name: m.name, email: m.email, role: m.role, streak: m.streak,
      totalAyat: ua.length, tested: testedToday.length, remembered: remembered.length,
      needReview: overdue.length, lastActive: m.last_active_date || undefined,
    });
  }
  return results.sort((a, b) => b.tested - a.tested);
}
