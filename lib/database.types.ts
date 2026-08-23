export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          name: string;
          email: string;
          role: 'admin' | 'teacher' | 'student';
          group_id: string | null;
          streak: number;
          last_active_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['profiles']['Row']> & { id: string; name: string; email: string };
        Update: Partial<Database['public']['Tables']['profiles']['Row']>;
      };
      groups: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          invite_code: string;
          created_by: string | null;
          created_at: string;
        };
        Insert: { name: string; description?: string; created_by?: string };
        Update: Partial<Database['public']['Tables']['groups']['Row']>;
      };
      ayat: {
        Row: {
          id: string;
          reference: string;
          surah_number: number;
          ayah_number: number;
          arabic_text: string | null;
          translation: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['ayat']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['ayat']['Row']>;
      };
      user_ayat: {
        Row: {
          id: string;
          user_id: string;
          ayah_id: string;
          theme: string | null;
          context: string | null;
          tadabbur: string | null;
          why_saved: string | null;
          tags: string[];
          recall_score: number;
          attempts: number;
          consecutive_ingat: number;
          last_tested_at: string | null;
          next_review_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['user_ayat']['Row']> & { user_id: string; ayah_id: string };
        Update: Partial<Database['public']['Tables']['user_ayat']['Row']>;
      };
      test_attempts: {
        Row: {
          id: string;
          user_id: string;
          user_ayah_id: string;
          grade: 'lupa' | 'teragak-agak' | 'ingat';
          score: number;
          tested_at: string;
        };
        Insert: Omit<Database['public']['Tables']['test_attempts']['Row'], 'id' | 'tested_at'>;
        Update: never;
      };
    };
  };
}

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Group = Database['public']['Tables']['groups']['Row'];
export type AyahRow = Database['public']['Tables']['ayat']['Row'];
export type UserAyah = Database['public']['Tables']['user_ayat']['Row'];
export type TestAttempt = Database['public']['Tables']['test_attempts']['Row'];
