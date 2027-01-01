import { describe, expect, it } from 'vitest';
import { getAuthRedirectUrl } from '../lib/supabase';
import {
  getAccountCardStyle,
  getWealthAccountColor,
  normalizeInstitutionKey,
} from './institutionColors';

describe('institution color palette', () => {
  it('normalizes casing and whitespace so same institution shares identical color', () => {
    expect(normalizeInstitutionKey('  BCA  ')).toBe('bca');
    const c1 = getWealthAccountColor('BCA', 'cash');
    const c2 = getWealthAccountColor('bca', 'emergency');
    const c3 = getWealthAccountColor('  Bca   ', 'investment');
    expect(c1).toEqual(c2);
    expect(c2).toEqual(c3);
  });

  it('assigns distinct brand-inspired accents for common Indonesian platforms', () => {
    const bca = getWealthAccountColor('BCA', 'cash').accentLight;
    const bibit = getWealthAccountColor('Bibit', 'investment').accentLight;
    const ovo = getWealthAccountColor('OVO', 'ewallet').accentLight;
    const jago = getWealthAccountColor('Bank Jago', 'cash').accentLight;
    expect(new Set([bca, bibit, ovo, jago]).size).toBe(4);
  });

  it('matches known preset inside longer label while hashing unknown institutions deterministically', () => {
    expect(getWealthAccountColor('Bank BCA Digital', 'cash')).toEqual(
      getWealthAccountColor('BCA', 'cash')
    );
    expect(getWealthAccountColor('Bank Daerah XYZ', 'cash')).toEqual(
      getWealthAccountColor('bank daerah xyz', 'investment')
    );
  });

  it('falls back to group color when institution is blank', () => {
    const cash = getWealthAccountColor('', 'cash');
    const liability = getWealthAccountColor(undefined, 'liability');
    expect(cash.accentLight).not.toBe(liability.accentLight);

    const lightStyle = getAccountCardStyle(cash, 'light');
    const darkStyle = getAccountCardStyle(cash, 'dark');
    expect(lightStyle.cardStyle.borderLeftWidth).toBe('4px');
    expect(lightStyle.dotColor).toBe(cash.accentLight);
    expect(darkStyle.dotColor).toBe(cash.accentDark);
  });
});

describe('getAuthRedirectUrl', () => {
  it('prefers valid VITE_SITE_URL and ensures trailing slash', () => {
    expect(
      getAuthRedirectUrl('http://localhost:5173', 'https://monetra-by-nafilok.vercel.app')
    ).toBe('https://monetra-by-nafilok.vercel.app/');
    expect(
      getAuthRedirectUrl('http://localhost:5173', 'https://monetra-by-nafilok.vercel.app///')
    ).toBe('https://monetra-by-nafilok.vercel.app/');
  });

  it('falls back to current origin when VITE_SITE_URL is unset or placeholder', () => {
    expect(getAuthRedirectUrl('https://monetra-by-nafilok.vercel.app', '')).toBe(
      'https://monetra-by-nafilok.vercel.app/'
    );
    expect(
      getAuthRedirectUrl(
        'https://monetra-by-nafilok.vercel.app',
        'https://YOUR_PRODUCTION_DOMAIN.com'
      )
    ).toBe('https://monetra-by-nafilok.vercel.app/');
  });
});

