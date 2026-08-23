// ============================================================
// SHARED TYPES — digunakan oleh kedua-dua local (IndexedDB)
// dan cloud (Supabase) storage layer
// ============================================================

export type RecallGrade = 'lupa' | 'teragak-agak' | 'ingat';
export type UserRole = 'admin' | 'teacher' | 'student';
export type StorageMode = 'local' | 'cloud';

// Ayah untuk display (merged dari ayat + user_ayat)
export interface Ayah {
  id: string;           // user_ayat.id atau local id
  ayahDbId?: string;    // ayat.id (cloud only)
  reference: string;
  surahNumber: number;
  ayahNumber: number;
  arabicText?: string;
  translation?: string;
  theme?: string;
  context?: string;
  tadabbur?: string;
  whySaved?: string;
  tags?: string[];
  recallScore: number;
  attempts: number;
  consecutiveIngat?: number;
  lastTested?: string;
  nextReview?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  groupId?: string;
  streak: number;
  lastActiveDate?: string;
}

export interface GroupInfo {
  id: string;
  name: string;
  description?: string;
  inviteCode: string;
  createdBy?: string;
}

export interface MemberProgress {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  streak: number;
  totalAyat: number;
  tested: number;
  remembered: number;
  needReview: number;
  lastActive?: string;
}

export type SortOption = 'recent' | 'tested' | 'weakest' | 'surah' | 'review';
export type FilterOption = 'all' | 'review' | 'random';
