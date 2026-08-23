import { Ayah, RecallGrade } from './types';
import { saveAyah } from './storage';

function getWeight(ayah: Ayah): number {
  const daysSinceTested = ayah.lastTested
    ? (Date.now() - new Date(ayah.lastTested).getTime()) / (1000 * 60 * 60 * 24)
    : 30;

  let base = 1;
  if (ayah.attempts === 0) base = 4;
  else if (ayah.recallScore < 0.5) base = 5;
  else if (ayah.recallScore < 1.5) base = 3;
  else base = 1;

  const recencyMult = Math.min(1 + daysSinceTested / 7, 3);
  return base * recencyMult;
}

export function selectNextAyah(ayat: Ayah[], excludeId?: string): Ayah | null {
  if (ayat.length === 0) return null;
  const pool = excludeId && ayat.length > 1 ? ayat.filter(a => a.id !== excludeId) : ayat;
  const weights = pool.map(getWeight);
  const total = weights.reduce((s, w) => s + w, 0);
  let rand = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    rand -= weights[i];
    if (rand <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function filterAyatForTest(ayat: Ayah[], filter: string, theme?: string): Ayah[] {
  let result = [...ayat];
  if (theme && theme !== 'all') {
    const t = theme.toLowerCase();
    result = result.filter(a =>
      a.theme?.toLowerCase() === t ||
      a.tags?.some(tag => tag.toLowerCase() === t)
    );
  }
  if (filter === 'review') {
    result = result.filter(a => a.recallScore < 1.5 || a.attempts === 0);
  }
  return result;
}

export async function recordRecall(ayah: Ayah, grade: RecallGrade): Promise<Ayah> {
  const scoreMap: Record<RecallGrade, number> = { lupa: 0, 'teragak-agak': 1, ingat: 2 };
  const newScore = scoreMap[grade];
  const newAttempts = ayah.attempts + 1;
  const alpha = 0.4;
  const newRecallScore = ayah.attempts === 0 ? newScore : ayah.recallScore * (1 - alpha) + newScore * alpha;

  const updated: Ayah = {
    ...ayah,
    attempts: newAttempts,
    recallScore: Math.max(0, Math.min(2, newRecallScore)),
    lastTested: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await saveAyah(updated);
  return updated;
}

export function getRecallStatus(score: number, attempts: number): {
  label: string; color: string; bg: string; dot: string;
} {
  if (attempts === 0) return { label: 'Belum diuji', color: 'var(--text-muted)', bg: 'var(--border)', dot: '⚪' };
  if (score >= 1.7) return { label: 'Kuat', color: 'var(--success)', bg: 'var(--success-light)', dot: '🟢' };
  if (score >= 0.8) return { label: 'Sederhana', color: 'var(--warning)', bg: 'var(--warning-light)', dot: '🟡' };
  return { label: 'Perlu review', color: 'var(--danger)', bg: 'var(--danger-light)', dot: '🔴' };
}

export function getRecallPercent(score: number): number {
  return Math.round((score / 2) * 100);
}

export function getWeakestAyat(ayat: Ayah[], limit = 5): Ayah[] {
  return [...ayat]
    .filter(a => a.attempts > 0)
    .sort((a, b) => a.recallScore - b.recallScore || new Date(b.lastTested ?? 0).getTime() - new Date(a.lastTested ?? 0).getTime())
    .slice(0, limit);
}

export function getDailyStats(ayat: Ayah[]): { tested: number; remembered: number; needReview: number } {
  const today = new Date().toDateString();
  const testedToday = ayat.filter(a => a.lastTested && new Date(a.lastTested).toDateString() === today);
  const remembered = testedToday.filter(a => a.recallScore >= 1.5);
  const needReview = ayat.filter(a => a.recallScore < 1.0 && a.attempts > 0);
  return { tested: testedToday.length, remembered: remembered.length, needReview: needReview.length };
}

export function getAllThemes(ayat: Ayah[]): string[] {
  const themes = new Set<string>();
  ayat.forEach(a => {
    if (a.theme) themes.add(a.theme);
    a.tags?.forEach(t => themes.add(t));
  });
  return Array.from(themes).sort();
}
