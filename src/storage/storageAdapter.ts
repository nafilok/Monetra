import type { MonetraState } from '../types/finance';

export const STORAGE_KEY = 'monetra_state_v1';
export const THEME_KEY = 'monetra_theme_v1';

export function getStorageKey(userId?: string): string {
  return userId ? `${STORAGE_KEY}_${userId}` : STORAGE_KEY;
}

export interface StorageAdapter {
  load(userId?: string): MonetraState | null;
  save(state: MonetraState, userId?: string): void;
  clear(userId?: string): void;
}

/**
 * LocalStorage-backed persistence & per-user cloud cache adapter.
 */
export const localStorageAdapter: StorageAdapter = {
  load(userId?: string) {
    try {
      const raw = window.localStorage.getItem(getStorageKey(userId));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as MonetraState;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.expenses)) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  },

  save(state: MonetraState, userId?: string) {
    try {
      window.localStorage.setItem(getStorageKey(userId), JSON.stringify(state));
    } catch (err) {
      console.warn('Monetra: unable to persist state to localStorage', err);
    }
  },

  clear(userId?: string) {
    try {
      window.localStorage.removeItem(getStorageKey(userId));
    } catch {
      // ignore
    }
  },
};

export function loadStoredTheme(): 'light' | 'dark' {
  try {
    const val = window.localStorage.getItem(THEME_KEY);
    if (val === 'light' || val === 'dark') return val;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function saveStoredTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}
