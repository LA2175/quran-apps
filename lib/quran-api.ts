export interface QuranVerseData {
  arabicText: string;
  translation: string;
}

// Using alquran.cloud - free, no auth, supports Malay
const BASE = 'https://api.alquran.cloud/v1';
const ARABIC_ED = 'quran-uthmani';
const MALAY_ED = 'ms.basmeih';

async function safeFetch(url: string): Promise<unknown | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(8000),
      headers: { 'Accept': 'application/json' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchVerseData(surah: number, ayah: number): Promise<QuranVerseData | null> {
  const [ar, ms] = await Promise.all([
    safeFetch(`${BASE}/ayah/${surah}:${ayah}/${ARABIC_ED}`),
    safeFetch(`${BASE}/ayah/${surah}:${ayah}/${MALAY_ED}`),
  ]);

  const arData = ar as { code?: number; data?: { text?: string } } | null;
  const msData = ms as { code?: number; data?: { text?: string } } | null;

  if (!arData || arData.code !== 200 || !arData.data?.text) return null;

  return {
    arabicText: arData.data.text,
    translation: msData?.code === 200 ? (msData.data?.text ?? '') : '',
  };
}

export async function fetchMultipleVerses(
  refs: Array<{ surah: number; ayah: number }>
): Promise<Map<string, QuranVerseData>> {
  const results = new Map<string, QuranVerseData>();
  // Batch with short delay to be API-friendly
  const BATCH = 4;
  for (let i = 0; i < refs.length; i += BATCH) {
    const batch = refs.slice(i, i + BATCH);
    await Promise.all(
      batch.map(async ({ surah, ayah }) => {
        const data = await fetchVerseData(surah, ayah);
        if (data) results.set(`${surah}:${ayah}`, data);
      })
    );
    if (i + BATCH < refs.length) await new Promise(r => setTimeout(r, 400));
  }
  return results;
}
