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

function normalizeRedirectBase(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  return `${trimmed}/`;
}

export function getAuthRedirectUrl(
  originOverride?: string,
  envSiteUrlOverride?: string
): string {
  const rawSiteUrl = (
    envSiteUrlOverride !== undefined
      ? envSiteUrlOverride
      : (import.meta.env.VITE_SITE_URL ?? '')
  ).trim();

  if (isRealValue(rawSiteUrl, 'https://YOUR_') && /^https?:\/\//i.test(rawSiteUrl)) {
    return normalizeRedirectBase(rawSiteUrl);
  }

  const origin =
    originOverride !== undefined
      ? originOverride
      : typeof window !== 'undefined'
      ? window.location.origin
      : '';

  return origin ? normalizeRedirectBase(origin) : '/';
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
