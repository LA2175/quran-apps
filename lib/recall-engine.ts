import { Ayah, RecallGrade } from './types';

// ============================================================
// SPACED REPETITION — simplified SM-2 variant
// ============================================================

const REVIEW_INTERVALS: Record<RecallGrade, (consecutiveIngat: number) => number> = {
  'lupa':          () => 0,        // hari yang sama
  'teragak-agak':  () => 2,        // 2 hari
  'ingat':         (c) => c >= 3 ? 14 : c >= 2 ? 7 : 4,  // 4 → 7 → 14 hari
};

export function calcNextReview(grade: RecallGrade, consecutiveIngat: number): Date {
  const days = REVIEW_INTERVALS[grade](consecutiveIngat);
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function calcNewConsecutiveIngat(grade: RecallGrade, prev: number): number {
  if (grade === 'ingat') return prev + 1;
  if (grade === 'lupa') return 0;
  return Math.max(0, prev - 1);
}

// ============================================================
// WEIGHTED RANDOM SELECTION
// ============================================================

export function getWeight(ayah: Ayah): number {
  const now = Date.now();

  // Overdue review = boost weight
  const overdueBonus = ayah.nextReview
    ? Math.max(0, (now - new Date(ayah.nextReview).getTime()) / (1000 * 60 * 60 * 24))
    : 5;

  let base = 1;
  if (ayah.attempts === 0) base = 5;
  else if (ayah.recallScore < 0.5) base = 5;
  else if (ayah.recallScore < 1.2) base = 3;
  else base = 1;

  return base + Math.min(overdueBonus, 4);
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
      a.theme?.toLowerCase() === t || a.tags?.some(tag => tag.toLowerCase() === t)
    );
  }
  if (filter === 'review') {
    const now = new Date();
    result = result.filter(a =>
      a.attempts === 0 ||
      a.recallScore < 1.5 ||
      (a.nextReview && new Date(a.nextReview) <= now)
    );
  }
  return result;
}

// ============================================================
// RECALL STATUS DISPLAY
// ============================================================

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
    .sort((a, b) => a.recallScore - b.recallScore)
    .slice(0, limit);
}

export function getOverdueAyat(ayat: Ayah[]): Ayah[] {
  const now = new Date();
  return ayat.filter(a => a.nextReview && new Date(a.nextReview) <= now);
}

export function getDailyStats(ayat: Ayah[]): { tested: number; remembered: number; needReview: number } {
  const today = new Date().toDateString();
  const testedToday = ayat.filter(a => a.lastTested && new Date(a.lastTested).toDateString() === today);
  const remembered = testedToday.filter(a => a.recallScore >= 1.5);
  const overdue = getOverdueAyat(ayat);
  return { tested: testedToday.length, remembered: remembered.length, needReview: overdue.length };
}

export function getAllThemes(ayat: Ayah[]): string[] {
  const themes = new Set<string>();
  ayat.forEach(a => {
    if (a.theme) themes.add(a.theme);
    a.tags?.forEach(t => themes.add(t));
  });
  return Array.from(themes).sort();
}
