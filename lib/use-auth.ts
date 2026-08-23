'use client';
import { useState, useEffect, useCallback } from 'react';
import { getClient, isSupabaseConfigured } from './supabase/client';
import { getProfile } from './cloud-storage';
import { UserProfile } from './types';

export type AuthState = 'loading' | 'authenticated' | 'unauthenticated';

export function useAuth() {
  const [state, setState] = useState<AuthState>('loading');
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const loadProfile = useCallback(async (userId: string) => {
    const p = await getProfile(userId);
    setProfile(p);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setState('unauthenticated');
      return;
    }

    const sb = getClient();

    sb.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email ?? '' });
        loadProfile(session.user.id);
        setState('authenticated');
      } else {
        setState('unauthenticated');
      }
    });

    const { data: { subscription } } = sb.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({ id: session.user.id, email: session.user.email ?? '' });
        loadProfile(session.user.id);
        setState('authenticated');
      } else {
        setUser(null);
        setProfile(null);
        setState('unauthenticated');
      }
    });

    return () => subscription.unsubscribe();
  }, [loadProfile]);

  const signOut = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    await getClient().auth.signOut();
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) await loadProfile(user.id);
  }, [user, loadProfile]);

  return { state, user, profile, signOut, refreshProfile };
}
