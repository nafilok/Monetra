import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const GUEST_BYPASS_KEY = 'monetra_guest_bypass_v1';

interface AuthActionResult {
  error?: string;
}

interface AuthContextValue {
  isConfigured: boolean;
  session: Session | null;
  user: User | null;
  loading: boolean;
  guestBypass: boolean;
  setGuestBypass: (bypass: boolean) => void;
  sendMagicLink: (email: string) => Promise<AuthActionResult>;
  verifyEmailOtp: (email: string, token: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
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
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession ?? null);
      if (nextSession?.user) {
        setGuestBypass(false);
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
        emailRedirectTo: window.location.origin,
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
        guestBypass,
        setGuestBypass,
        sendMagicLink,
        verifyEmailOtp,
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
