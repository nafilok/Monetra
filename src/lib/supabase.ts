import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

function isRealValue(value: string, placeholderPrefix: string): boolean {
  if (!value) return false;
  if (value.includes('YOUR_')) return false;
  if (value.startsWith(placeholderPrefix)) return false;
  return true;
}

export const isSupabaseConfigured: boolean =
  isRealValue(rawUrl, 'https://YOUR_') &&
  /^https?:\/\//i.test(rawUrl) &&
  isRealValue(rawAnonKey, 'YOUR_');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
