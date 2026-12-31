import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import { TNM_COLORS, type ApplicationRecord, type LanguageCode, type MembershipRecord, type ProfileRecord } from '@tnm/shared';
import { supabase } from '@/lib/supabase';

interface AuthContextValue {
  session: Session | null;
  profile: ProfileRecord | null;
  membership: MembershipRecord | null;
  application: ApplicationRecord | null;
  theme: typeof TNM_COLORS;
  language: LanguageCode;
  loading: boolean;
  setLanguage: (lang: LanguageCode) => Promise<void>;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [membership, setMembership] = useState<MembershipRecord | null>(null);
  const [application, setApplication] = useState<ApplicationRecord | null>(null);
  const [language, setLangState] = useState<LanguageCode>('en');
  const [loading, setLoading] = useState(true);

  const loadMemberContext = useCallback(async (activeSession: Session | null) => {
    setLoading(true);
    try {
      const appSlug = process.env.EXPO_PUBLIC_APP_SLUG || 'tnm';
      const { data: appRow } = await supabase
        .from('applications')
        .select('*')
        .eq('slug', appSlug)
        .maybeSingle();
      setApplication((appRow as ApplicationRecord) ?? null);

      if (!activeSession?.user) {
        setProfile(null);
        setMembership(null);
        return;
      }

      const uid = activeSession.user.id;
      const [profRes, memRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
        appRow
          ? supabase
              .from('application_memberships')
              .select('*')
              .eq('user_id', uid)
              .eq('application_id', appRow.id)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      const prof = (profRes.data as ProfileRecord) ?? null;
      setProfile(prof);
      if (prof?.preferred_language) {
        setLangState(prof.preferred_language);
      }
      setMembership((memRes.data as MembershipRecord) ?? null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadMemberContext(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      loadMemberContext(nextSession);
    });

    return () => listener.subscription.unsubscribe();
  }, [loadMemberContext]);

  const setLanguage = async (lang: LanguageCode) => {
    setLangState(lang);
    if (session?.user) {
      await supabase.from('profiles').update({ preferred_language: lang }).eq('id', session.user.id);
    }
  };

  const refresh = async () => {
    setLoading(true);
    const { data } = await supabase.auth.getSession();
    await loadMemberContext(data.session);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setMembership(null);
  };

  const dynamicTheme = {
    ...TNM_COLORS,
    primaryEmerald: (application?.theme_config?.primary as typeof TNM_COLORS.primaryEmerald) || TNM_COLORS.primaryEmerald,
    deepForest: (application?.theme_config?.deepForest as typeof TNM_COLORS.deepForest) || TNM_COLORS.deepForest,
    royalGold: (application?.theme_config?.royalGold as typeof TNM_COLORS.royalGold) || TNM_COLORS.royalGold,
    lightGold: (application?.theme_config?.lightGold as typeof TNM_COLORS.lightGold) || TNM_COLORS.lightGold,
    warmIvory: (application?.theme_config?.warmIvory as typeof TNM_COLORS.warmIvory) || TNM_COLORS.warmIvory,
    softMint: (application?.theme_config?.softMint as typeof TNM_COLORS.softMint) || TNM_COLORS.softMint,
    background: (application?.theme_config?.background as typeof TNM_COLORS.background) || TNM_COLORS.background,
  };

  return (
    <AuthContext.Provider
      value={{ session, profile, membership, application, theme: dynamicTheme, language, loading, setLanguage, refresh, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
