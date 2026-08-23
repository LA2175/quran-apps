'use client';

import { useState, useEffect, useCallback } from 'react';
import { Ayah } from './types';
import { getAllAyat, saveAyah, saveAyat, deleteAyah } from './storage';
import { parseAyahCodes } from './ayah-parser';
import { fetchMultipleVerses } from './quran-api';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function useAyat() {
  const [ayat, setAyat] = useState<Ayah[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await getAllAyat();
      setAyat(data);
    } catch {
      console.warn('Storage unavailable');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addAyahCodes = useCallback(async (input: string): Promise<{ added: number; errors: string[] }> => {
    const { valid, errors } = parseAyahCodes(input);
    if (valid.length === 0) return { added: 0, errors: errors.length ? errors : ['Tiada kod ayat yang sah ditemui.'] };

    const existingRefs = new Set(ayat.map(a => a.reference));
    const newRefs = valid.filter(r => !existingRefs.has(r.reference));

    if (newRefs.length === 0) {
      return { added: 0, errors: ['Semua ayat ini sudah ada dalam senarai anda.'] };
    }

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

    // Fetch Arabic + translation in background
    fetchMultipleVerses(newRefs.map(r => ({ surah: r.surah, ayah: r.ayah }))).then(async verseMap => {
      const updated = newAyat.map(a => {
        const data = verseMap.get(a.reference);
        if (!data) return a;
        return { ...a, arabicText: data.arabicText, translation: data.translation, updatedAt: new Date().toISOString() };
      });
      await saveAyat(updated);
      setAyat(prev => {
        const map = new Map(prev.map(a => [a.id, a]));
        updated.forEach(a => map.set(a.id, a));
        return Array.from(map.values());
      });
    });

    return { added: newAyat.length, errors };
  }, [ayat]);

  const updateAyah = useCallback(async (updated: Ayah) => {
    const stamped = { ...updated, updatedAt: new Date().toISOString() };
    await saveAyah(stamped);
    setAyat(prev => prev.map(a => a.id === updated.id ? stamped : a));
  }, []);

  const removeAyah = useCallback(async (id: string) => {
    await deleteAyah(id);
    setAyat(prev => prev.filter(a => a.id !== id));
  }, []);

  return { ayat, loading, addAyahCodes, updateAyah, removeAyah, reload: load };
}
