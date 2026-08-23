export type RecallGrade = 'lupa' | 'teragak-agak' | 'ingat';

export interface Ayah {
  id: string;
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
  recallScore: number;   // 0–2 weighted average
  attempts: number;
  lastTested?: string;
  createdAt: string;
  updatedAt: string;
}

export type SortOption = 'recent' | 'tested' | 'weakest' | 'surah';
export type FilterOption = 'all' | 'review' | 'random';
