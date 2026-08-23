'use client';
import { useState, useEffect, useCallback } from 'react';
import { Ayah, RecallGrade } from './types';
import { getAllAyat, saveAyah, saveAyat, deleteAyah } from './storage';
import { parseAyahCodes } from './ayah-parser';
import { fetchMultipleVerses } from './quran-api';
import { calcNextReview, calcNewConsecutiveIngat } from './recall-engine';
import {
  cloudGetAllAyat, cloudAddAyat, cloudUpdateAyah,
  cloudRecordRecall, cloudDeleteAyah
} from './cloud-storage';
import { isSupabaseConfigured } from './supabase/client';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useAyat(userId?: string) {
  const [ayat, setAyat] = useState<Ayah[]>([]);
  const [loading, setLoading] = useState(true);
  const isCloud = !!(userId && isSupabaseConfigured());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = isCloud ? await cloudGetAllAyat() : await getAllAyat();
      setAyat(data);
    } catch { setAyat([]); }
    finally { setLoading(false); }
  }, [isCloud]);

  useEffect(() => { load(); }, [load]);

  const addAyahCodes = useCallback(async (input: string): Promise<{ added: number; errors: string[] }> => {
    const { valid, errors } = parseAyahCodes(input);
    if (valid.length === 0) return { added: 0, errors: errors.length ? errors : ['Tiada kod ayat yang sah.'] };

    const existingRefs = new Set(ayat.map(a => a.reference));
    const newRefs = valid.filter(r => !existingRefs.has(r.reference));
    if (newRefs.length === 0) return { added: 0, errors: ['Semua ayat ini sudah ada.'] };

    if (isCloud && userId) {
      const result = await cloudAddAyat(newRefs, userId);
      await load();
      return result;
    }

    // Local mode
    const now = new Date().toISOString();
    const newAyat: Ayah[] = newRefs.map(ref => ({
      id: generateId(),
      reference: ref.reference,
      surahNumber: ref.surah,
      ayahNumber: ref.ayah,
      recallScore: 0,
      attempts: 0,
      createdAt: now,
      updatedAt: now,
    }));
    await saveAyat(newAyat);
    setAyat(prev => [...prev, ...newAyat]);

    fetchMultipleVerses(newRefs.map(r => ({ surah: r.surah, ayah: r.ayah }))).then(async verseMap => {
      const updated = newAyat.map(a => {
        const d = verseMap.get(a.reference);
        return d ? { ...a, arabicText: d.arabicText, translation: d.translation, updatedAt: new Date().toISOString() } : a;
      });
      await saveAyat(updated);
      setAyat(prev => {
        const map = new Map(prev.map(a => [a.id, a]));
        updated.forEach(a => map.set(a.id, a));
        return Array.from(map.values());
      });
    });

    return { added: newAyat.length, errors };
  }, [ayat, isCloud, userId, load]);

  const updateAyah = useCallback(async (updated: Ayah) => {
    const stamped = { ...updated, updatedAt: new Date().toISOString() };
    if (isCloud) {
      await cloudUpdateAyah(stamped);
    } else {
      await saveAyah(stamped);
    }
    setAyat(prev => prev.map(a => a.id === updated.id ? stamped : a));
  }, [isCloud]);

  const recordRecall = useCallback(async (ayah: Ayah, grade: RecallGrade): Promise<Ayah> => {
    if (isCloud && userId) {
      const updated = await cloudRecordRecall(ayah, grade, userId);
      setAyat(prev => prev.map(a => a.id === updated.id ? updated : a));
      return updated;
    }

    // Local spaced repetition
    const scoreMap: Record<RecallGrade, number> = { lupa: 0, 'teragak-agak': 1, ingat: 2 };
    const newScore = scoreMap[grade];
    const alpha = 0.4;
    const newAttempts = ayah.attempts + 1;
    const newRecall = ayah.attempts === 0 ? newScore : ayah.recallScore * (1 - alpha) + newScore * alpha;
    const newConsecutive = calcNewConsecutiveIngat(grade, ayah.consecutiveIngat || 0);
    const nextReview = calcNextReview(grade, newConsecutive);
    const now = new Date().toISOString();

    const updated: Ayah = {
      ...ayah,
      recallScore: Math.max(0, Math.min(2, newRecall)),
      attempts: newAttempts,
      consecutiveIngat: newConsecutive,
      lastTested: now,
      nextReview: nextReview.toISOString(),
      updatedAt: now,
    };
    await saveAyah(updated);
    setAyat(prev => prev.map(a => a.id === updated.id ? updated : a));
    return updated;
  }, [isCloud, userId]);

  const removeAyah = useCallback(async (id: string) => {
    if (isCloud) await cloudDeleteAyah(id);
    else await deleteAyah(id);
    setAyat(prev => prev.filter(a => a.id !== id));
  }, [isCloud]);

  return { ayat, loading, addAyahCodes, updateAyah, recordRecall, removeAyah, reload: load };
}
