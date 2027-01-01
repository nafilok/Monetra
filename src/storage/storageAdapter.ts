import type { MonetraState } from '../types/finance';

export const STORAGE_KEY = 'monetra_state_v1';
export const THEME_KEY = 'monetra_theme_v1';

export interface StorageAdapter {
  load(): MonetraState | null;
  save(state: MonetraState): void;
  clear(): void;
}

/**
 * LocalStorage-backed persistence adapter.
 * Structured as a small interface so Supabase / Firebase / IndexedDB can
 * replace it later with minimal changes in FinanceContext.
 */
export const localStorageAdapter: StorageAdapter = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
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

  save(state: MonetraState) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Monetra: unable to persist state to localStorage', err);
    }
  },

  clear() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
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
