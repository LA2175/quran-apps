// Approximate ayah counts per surah (1-indexed)
const SURAH_AYAH_COUNT: number[] = [
  0, // placeholder for 0-index
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
  123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
  34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
  60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
  28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
  15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
  5, 4, 5, 6,
];

export interface ParsedRef {
  surah: number;
  ayah: number;
  reference: string;
}

export interface ParseResult {
  valid: ParsedRef[];
  errors: string[];
}

function validateSurah(s: number): boolean {
  return Number.isInteger(s) && s >= 1 && s <= 114;
}

function validateAyah(surah: number, ayah: number): boolean {
  if (!validateSurah(surah)) return false;
  const max = SURAH_AYAH_COUNT[surah];
  return Number.isInteger(ayah) && ayah >= 1 && ayah <= max;
}

function parseSingleRef(raw: string): { refs: ParsedRef[]; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { refs: [] };

  // Match surah:ayah or surah:ayah-ayahEnd
  const rangeMatch = trimmed.match(/^(\d+):(\d+)-(\d+)$/);
  const singleMatch = trimmed.match(/^(\d+):(\d+)$/);

  if (rangeMatch) {
    const surah = parseInt(rangeMatch[1], 10);
    const ayahStart = parseInt(rangeMatch[2], 10);
    const ayahEnd = parseInt(rangeMatch[3], 10);

    if (!validateSurah(surah)) {
      return { refs: [], error: `"${trimmed}": Nombor surah mesti antara 1–114` };
    }
    if (ayahStart > ayahEnd) {
      return { refs: [], error: `"${trimmed}": Ayat permulaan mesti lebih kecil daripada ayat akhiran` };
    }
    if (!validateAyah(surah, ayahStart)) {
      return { refs: [], error: `"${trimmed}": Ayat ${ayahStart} tidak wujud dalam Surah ${surah}` };
    }
    if (!validateAyah(surah, ayahEnd)) {
      return { refs: [], error: `"${trimmed}": Ayat ${ayahEnd} tidak wujud dalam Surah ${surah}` };
    }

    const refs: ParsedRef[] = [];
    for (let a = ayahStart; a <= ayahEnd; a++) {
      refs.push({ surah, ayah: a, reference: `${surah}:${a}` });
    }
    return { refs };
  }

  if (singleMatch) {
    const surah = parseInt(singleMatch[1], 10);
    const ayah = parseInt(singleMatch[2], 10);

    if (!validateSurah(surah)) {
      return { refs: [], error: `"${trimmed}": Nombor surah mesti antara 1–114` };
    }
    if (!validateAyah(surah, ayah)) {
      return { refs: [], error: `"${trimmed}": Ayat ${ayah} tidak wujud dalam Surah ${surah}` };
    }
    return { refs: [{ surah, ayah, reference: `${surah}:${ayah}` }] };
  }

  return { refs: [], error: `"${trimmed}": Format tidak dikenali. Gunakan format seperti 2:153 atau 2:153-157` };
}

export function parseAyahCodes(input: string): ParseResult {
  // Split by newline, comma, or semicolon
  const parts = input
    .split(/[\n,;]+/)
    .map(p => p.trim())
    .filter(p => p.length > 0);

  const valid: ParsedRef[] = [];
  const errors: string[] = [];
  const seen = new Set<string>();

  for (const part of parts) {
    const { refs, error } = parseSingleRef(part);
    if (error) {
      errors.push(error);
    } else {
      for (const ref of refs) {
        if (!seen.has(ref.reference)) {
          seen.add(ref.reference);
          valid.push(ref);
        }
      }
    }
  }

  return { valid, errors };
}
