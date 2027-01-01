import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { getAuthRedirectUrl, isSupabaseConfigured, supabase } from '../lib/supabase';

const GUEST_BYPASS_KEY = 'monetra_guest_bypass_v1';

interface AuthActionResult {
  error?: string;
}

interface AuthContextValue {
  isConfigured: boolean;
  session: Session | null;
  user: User | null;
  loading: boolean;
  authUrlError: string | null;
  clearAuthUrlError: () => void;
  guestBypass: boolean;
  setGuestBypass: (bypass: boolean) => void;
  sendMagicLink: (email: string) => Promise<AuthActionResult>;
  verifyEmailOtp: (email: string, token: string) => Promise<AuthActionResult>;
  signInWithPassword: (email: string, password: string) => Promise<AuthActionResult>;
  signUpWithPassword: (
    email: string,
    password: string
  ) => Promise<AuthActionResult & { needsEmailConfirm?: boolean }>;
  updatePassword: (newPassword: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [authUrlError, setAuthUrlError] = useState<string | null>(null);
  const clearAuthUrlError = useCallback(() => setAuthUrlError(null), []);
  const [guestBypass, setGuestBypassState] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(GUEST_BYPASS_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const setGuestBypass = useCallback((bypass: boolean) => {
    setGuestBypassState(bypass);
    try {
      if (bypass) window.localStorage.setItem(GUEST_BYPASS_KEY, 'true');
      else window.localStorage.removeItem(GUEST_BYPASS_KEY);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    // Capture Supabase auth redirect error params (e.g. expired magic link) and clean URL
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const hashStr = window.location.hash.startsWith('#')
        ? window.location.hash.slice(1)
        : window.location.hash;
      const hashParams = new URLSearchParams(hashStr);

      const errDesc = hashParams.get('error_description') || searchParams.get('error_description');
      const errCode = hashParams.get('error') || searchParams.get('error');
      if (errDesc || errCode) {
        const message = (errDesc ?? errCode ?? '').replace(/\+/g, ' ').trim();
        if (message) setAuthUrlError(message);
        searchParams.delete('error');
        searchParams.delete('error_code');
        searchParams.delete('error_description');
        const nextQs = searchParams.toString();
        window.history.replaceState(
          {},
          '',
          `${window.location.pathname}${nextQs ? `?${nextQs}` : ''}`
        );
      }
    } catch {
      // ignore URL parsing issues
    }

    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session ?? null);
        if (data.session?.user) {
          setGuestBypass(false);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      if (nextSession?.user) {
        setGuestBypass(false);
        setAuthUrlError(null);
      }
      if (event === 'SIGNED_IN') {
        try {
          const hasAuthHash = window.location.hash.includes('access_token=');
          const hasAuthCode = window.location.search.includes('code=');
          if (hasAuthHash || hasAuthCode) {
            const sp = new URLSearchParams(window.location.search);
            sp.delete('code');
            const nextQs = sp.toString();
            window.history.replaceState(
              {},
              '',
              `${window.location.pathname}${nextQs ? `?${nextQs}` : ''}`
            );
          }
        } catch {
          // ignore
        }
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [setGuestBypass]);

  const sendMagicLink = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) return { error: 'Supabase is not configured yet.' };
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { error: 'Please enter a valid email address.' };
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: cleanEmail,
      options: {
        emailRedirectTo: getAuthRedirectUrl(),
        shouldCreateUser: true,
      },
    });
    if (error) return { error: error.message };
    return {};
  }, []);

  const verifyEmailOtp = useCallback(
    async (email: string, token: string): Promise<AuthActionResult> => {
      if (!supabase) return { error: 'Supabase is not configured yet.' };
      const cleanEmail = email.trim().toLowerCase();
      const cleanToken = token.trim().replace(/\s+/g, '');
      if (cleanToken.length < 6) {
        return { error: 'Please enter the 6-digit code from your email.' };
      }
      const { error } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'email',
      });
      if (error) return { error: error.message };
      return {};
    },
    []
  );

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase) return { error: 'Supabase is not configured yet.' };
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { error: 'Please enter a valid email address.' };
      }
      if (!password || password.length < 6) {
        return { error: 'Password must be at least 6 characters.' };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) return { error: error.message };
      return {};
    },
    []
  );

  const signUpWithPassword = useCallback(
    async (
      email: string,
      password: string
    ): Promise<AuthActionResult & { needsEmailConfirm?: boolean }> => {
      if (!supabase) return { error: 'Supabase is not configured yet.' };
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { error: 'Please enter a valid email address.' };
      }
      if (!password || password.length < 6) {
        return { error: 'Password must be at least 6 characters.' };
      }
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: getAuthRedirectUrl(),
        },
      });
      if (error) return { error: error.message };
      return { needsEmailConfirm: Boolean(!data.session && data.user) };
    },
    []
  );

  const updatePassword = useCallback(async (newPassword: string): Promise<AuthActionResult> => {
    if (!supabase) return { error: 'Supabase is not configured yet.' };
    if (!newPassword || newPassword.length < 6) {
      return { error: 'Password must be at least 6 characters.' };
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) return { error: error.message };
    return {};
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isConfigured: isSupabaseConfigured,
        session,
        user: session?.user ?? null,
        loading,
        authUrlError,
        clearAuthUrlError,
        guestBypass,
        setGuestBypass,
        sendMagicLink,
        verifyEmailOtp,
        signInWithPassword,
        signUpWithPassword,
        updatePassword,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
