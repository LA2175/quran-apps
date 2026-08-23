# Quran Taujih Trainer (QTT) — Gen 2

> Recall · Reflect · Deliver

Aplikasi hafalan Quran peribadi dan berkumpulan. Direka untuk memperkukuh ingatan ayat semasa taujih, usrah, dan tazkirah.

---

## Setup Cepat

### 1. Clone & Install

```bash
git clone https://github.com/USERNAME/quran-taujih-trainer.git
cd quran-taujih-trainer
npm install
```

### 2. Konfigurasi Environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
```

> **Tanpa Supabase:** App tetap berfungsi dalam mod tempatan (IndexedDB). Ciri kumpulan tidak akan aktif.

### 3. Setup Supabase (untuk ciri cloud & kumpulan)

1. Pergi ke [supabase.com](https://supabase.com) → New Project
2. Pergi ke **SQL Editor**
3. Salin kandungan `supabase/schema.sql` dan jalankan
4. Pergi ke **Settings → API** → salin URL dan Anon Key ke `.env.local`

### 4. Jalankan

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000)

---

## Deploy ke Vercel

```bash
npx vercel
```

Atau:
1. Push ke GitHub
2. Import di [vercel.com](https://vercel.com)
3. Tambah environment variables di Vercel Dashboard

---

## Ciri-ciri

| Ciri | Mod Tempatan | Mod Cloud |
|------|:---:|:---:|
| Tambah & ulangkaji ayat | ✅ | ✅ |
| Teks Arab + terjemahan Melayu | ✅ | ✅ |
| Spaced repetition | ✅ | ✅ |
| Tadabbur & nota peribadi | ✅ | ✅ |
| Export/Import JSON | ✅ | — |
| Sync multi-peranti | ❌ | ✅ |
| Log masuk / profil | ❌ | ✅ |
| Sistem kumpulan | ❌ | ✅ |
| Dashboard guru | ❌ | ✅ |
| Streak harian | ❌ | ✅ |
| PWA (boleh install) | ✅ | ✅ |

---

## Struktur Projek

```
app/
  page.tsx          # Dashboard utama
  test/             # Skrin ujian recall
  ayat/             # Senarai & detail ayat
  kumpulan/         # Pengurusan kumpulan
  login/            # Log masuk / daftar
  auth/callback/    # Supabase OAuth callback

components/         # Komponen UI
lib/
  supabase/         # Client Supabase
  storage.ts        # IndexedDB (mod tempatan)
  cloud-storage.ts  # Supabase (mod cloud)
  use-ayat.ts       # Hook dual-mode
  recall-engine.ts  # Algoritma spaced repetition
  ayah-parser.ts    # Parser kod ayat (2:153, 18:1-5)
  quran-api.ts      # Fetch teks Arab (alquran.cloud)

supabase/
  schema.sql        # Database schema + RLS
```

---

## Teknologi

- **Next.js 16** + TypeScript
- **Tailwind CSS v4**
- **Supabase** (Auth + PostgreSQL)
- **IndexedDB** via idb (offline/tempatan)
- **alquran.cloud API** (teks Arab + terjemahan Melayu)
- **PWA-ready**

---

## Cara Guna (Flow Utama)

1. Buka app
2. Tambah ayat: `2:153`, `3:139`, `18:13`
3. Tekan **MULA UJIAN**
4. Lihat kod → ingat semula → tekan **DEDAH AYAT**
5. Baca teks Arab, terjemahan, tadabbur
6. Gred: **LUPA / TERAGAK / INGAT**
7. Ulang — app tunjuk ayat lemah lebih kerap
