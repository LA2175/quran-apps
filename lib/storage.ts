import { openDB, IDBPDatabase } from 'idb';
import { Ayah } from './types';

const DB_NAME = 'quran-taujih-trainer';
const DB_VERSION = 1;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let dbPromise: Promise<IDBPDatabase<any>> | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getDB(): Promise<IDBPDatabase<any>> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('ayat')) {
          const store = db.createObjectStore('ayat', { keyPath: 'id' });
          store.createIndex('by-recall', 'recallScore');
          store.createIndex('by-surah', 'surahNumber');
        }
      },
    });
  }
  return dbPromise;
}

export async function getAllAyat(): Promise<Ayah[]> {
  const db = await getDB();
  return db.getAll('ayat');
}

export async function saveAyah(ayah: Ayah): Promise<void> {
  const db = await getDB();
  await db.put('ayat', ayah);
}

export async function saveAyat(ayat: Ayah[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('ayat', 'readwrite');
  await Promise.all([...ayat.map(a => tx.store.put(a)), tx.done]);
}

export async function deleteAyah(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('ayat', id);
}

export async function clearAllData(): Promise<void> {
  const db = await getDB();
  await db.clear('ayat');
}

export async function exportData(): Promise<string> {
  const ayat = await getAllAyat();
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), ayat }, null, 2);
}

export async function importData(jsonString: string): Promise<{ success: boolean; message: string }> {
  try {
    const parsed = JSON.parse(jsonString);
    if (!Array.isArray(parsed.ayat)) {
      return { success: false, message: 'Format tidak sah. Data ayat tidak ditemui.' };
    }
    for (const a of parsed.ayat) {
      if (!a.id || !a.reference || typeof a.surahNumber !== 'number') {
        return { success: false, message: 'Rekod tidak lengkap dalam fail import.' };
      }
    }
    const db = await getDB();
    const tx = db.transaction('ayat', 'readwrite');
    await tx.store.clear();
    await Promise.all([...parsed.ayat.map((a: Ayah) => tx.store.put(a)), tx.done]);
    return { success: true, message: `${parsed.ayat.length} ayat berjaya diimport.` };
  } catch {
    return { success: false, message: 'Gagal membaca fail. Pastikan format JSON yang betul.' };
  }
}
