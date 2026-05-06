import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

import type { Session } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

export type Profile = {
  id: string;
  role: 'admin' | 'barber' | 'user';
  barber_status: 'pending' | 'approved' | 'rejected';
  display_name: string | null;
  location: string | null;
  price: number | null;
  rating: number;
};

type AuthContextValue = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!isMounted) return;
      setSession(data.session ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, role, barber_status, display_name, location, price, rating')
      .eq('id', userId)
      .single();

    if (error) {
      console.warn('Failed to load profile', error.message);
      return;
    }

    setProfile(data);
  };

  useEffect(() => {
    if (!session?.user?.id) {
      setProfile(null);
      return;
    }

    fetchProfile(session.user.id);
  }, [session?.user?.id]);

  const refreshProfile = async () => {
    if (!session?.user?.id) return;
    await fetchProfile(session.user.id);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const value = useMemo(
    () => ({
      session,
      profile,
      loading,
      refreshProfile,
      signOut,
    }),
    [session, profile, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
