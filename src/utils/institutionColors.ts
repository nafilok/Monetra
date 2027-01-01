import type { CSSProperties } from 'react';
import type { WealthGroup } from '../types/finance';

export interface InstitutionColorTheme {
  accentLight: string;
  accentDark: string;
  badgeTextLight: string;
  badgeTextDark: string;
}

const GROUP_FALLBACK_THEMES: Record<WealthGroup, InstitutionColorTheme> = {
  cash: {
    accentLight: '#15803D',
    accentDark: '#34D399',
    badgeTextLight: '#14532D',
    badgeTextDark: '#86EFAC',
  },
  ewallet: {
    accentLight: '#0284C7',
    accentDark: '#38BDF8',
    badgeTextLight: '#0C4A6E',
    badgeTextDark: '#7DD3FC',
  },
  emergency: {
    accentLight: '#0F766E',
    accentDark: '#2DD4BF',
    badgeTextLight: '#134E4A',
    badgeTextDark: '#5EEAD4',
  },
  investment: {
    accentLight: '#4338CA',
    accentDark: '#818CF8',
    badgeTextLight: '#312E81',
    badgeTextDark: '#C7D2FE',
  },
  liability: {
    accentLight: '#BE123C',
    accentDark: '#FB7185',
    badgeTextLight: '#881337',
    badgeTextDark: '#FDA4AF',
  },
};

const INSTITUTION_PRESETS: { keywords: string[]; theme: InstitutionColorTheme }[] = [
  {
    keywords: ['blu'],
    theme: {
      accentLight: '#00A8B5',
      accentDark: '#22D3EE',
      badgeTextLight: '#0E7490',
      badgeTextDark: '#67E8F9',
    },
  },
  {
    keywords: ['bca'],
    theme: {
      accentLight: '#0060AF',
      accentDark: '#60A5FA',
      badgeTextLight: '#004682',
      badgeTextDark: '#93C5FD',
    },
  },
  {
    keywords: ['mandiri', 'livin'],
    theme: {
      accentLight: '#003D79',
      accentDark: '#60A5FA',
      badgeTextLight: '#002C59',
      badgeTextDark: '#BFDBFE',
    },
  },
  {
    keywords: ['bri', 'brimo'],
    theme: {
      accentLight: '#00529C',
      accentDark: '#38BDF8',
      badgeTextLight: '#003B70',
      badgeTextDark: '#BAE6FD',
    },
  },
  {
    keywords: ['bni', 'wondr'],
    theme: {
      accentLight: '#E85D04',
      accentDark: '#FB923C',
      badgeTextLight: '#9A3412',
      badgeTextDark: '#FDBA74',
    },
  },
  {
    keywords: ['bsi'],
    theme: {
      accentLight: '#009B97',
      accentDark: '#2DD4BF',
      badgeTextLight: '#115E59',
      badgeTextDark: '#99F6E4',
    },
  },
  {
    keywords: ['jago'],
    theme: {
      accentLight: '#D97706',
      accentDark: '#FBBF24',
      badgeTextLight: '#92400E',
      badgeTextDark: '#FDE68A',
    },
  },
  {
    keywords: ['seabank'],
    theme: {
      accentLight: '#EA580C',
      accentDark: '#FB923C',
      badgeTextLight: '#9A3412',
      badgeTextDark: '#FED7AA',
    },
  },
  {
    keywords: ['jenius', 'btpn', 'smbc'],
    theme: {
      accentLight: '#0284C7',
      accentDark: '#38BDF8',
      badgeTextLight: '#075985',
      badgeTextDark: '#BAE6FD',
    },
  },
  {
    keywords: ['cimb', 'octo'],
    theme: {
      accentLight: '#B91C1C',
      accentDark: '#F87171',
      badgeTextLight: '#7F1D1D',
      badgeTextDark: '#FCA5A5',
    },
  },
  {
    keywords: ['ocbc'],
    theme: {
      accentLight: '#DC2626',
      accentDark: '#F87171',
      badgeTextLight: '#991B1B',
      badgeTextDark: '#FECACA',
    },
  },
  {
    keywords: ['permata'],
    theme: {
      accentLight: '#15803D',
      accentDark: '#4ADE80',
      badgeTextLight: '#14532D',
      badgeTextDark: '#BBF7D0',
    },
  },
  {
    keywords: ['danamon'],
    theme: {
      accentLight: '#CA8A04',
      accentDark: '#FACC15',
      badgeTextLight: '#854D0E',
      badgeTextDark: '#FEF08A',
    },
  },
  {
    keywords: ['superbank'],
    theme: {
      accentLight: '#16A34A',
      accentDark: '#4ADE80',
      badgeTextLight: '#166534',
      badgeTextDark: '#86EFAC',
    },
  },
  {
    keywords: ['krom'],
    theme: {
      accentLight: '#4F46E5',
      accentDark: '#818CF8',
      badgeTextLight: '#3730A3',
      badgeTextDark: '#C7D2FE',
    },
  },
  {
    keywords: ['allo'],
    theme: {
      accentLight: '#7C3AED',
      accentDark: '#A78BFA',
      badgeTextLight: '#5B21B6',
      badgeTextDark: '#DDD6FE',
    },
  },
  {
    keywords: ['gopay', 'gojek'],
    theme: {
      accentLight: '#0097B2',
      accentDark: '#22D3EE',
      badgeTextLight: '#155E75',
      badgeTextDark: '#67E8F9',
    },
  },
  {
    keywords: ['ovo'],
    theme: {
      accentLight: '#6D28D9',
      accentDark: '#A78BFA',
      badgeTextLight: '#4C1D95',
      badgeTextDark: '#DDD6FE',
    },
  },
  {
    keywords: ['dana'],
    theme: {
      accentLight: '#0284C7',
      accentDark: '#38BDF8',
      badgeTextLight: '#0369A1',
      badgeTextDark: '#BAE6FD',
    },
  },
  {
    keywords: ['shopeepay', 'spay'],
    theme: {
      accentLight: '#EA580C',
      accentDark: '#FB923C',
      badgeTextLight: '#9A3412',
      badgeTextDark: '#FDBA74',
    },
  },
  {
    keywords: ['linkaja'],
    theme: {
      accentLight: '#E11D48',
      accentDark: '#FB7185',
      badgeTextLight: '#9F1239',
      badgeTextDark: '#FECDD3',
    },
  },
  {
    keywords: ['bibit'],
    theme: {
      accentLight: '#059669',
      accentDark: '#34D399',
      badgeTextLight: '#065F46',
      badgeTextDark: '#A7F3D0',
    },
  },
  {
    keywords: ['stockbit'],
    theme: {
      accentLight: '#047857',
      accentDark: '#34D399',
      badgeTextLight: '#064E3B',
      badgeTextDark: '#6EE7B7',
    },
  },
  {
    keywords: ['ajaib'],
    theme: {
      accentLight: '#2563EB',
      accentDark: '#60A5FA',
      badgeTextLight: '#1E40AF',
      badgeTextDark: '#BFDBFE',
    },
  },
  {
    keywords: ['bareksa'],
    theme: {
      accentLight: '#15803D',
      accentDark: '#4ADE80',
      badgeTextLight: '#14532D',
      badgeTextDark: '#BBF7D0',
    },
  },
  {
    keywords: ['pluang'],
    theme: {
      accentLight: '#1D4ED8',
      accentDark: '#60A5FA',
      badgeTextLight: '#1E3A8A',
      badgeTextDark: '#BFDBFE',
    },
  },
  {
    keywords: ['pintu'],
    theme: {
      accentLight: '#4F46E5',
      accentDark: '#818CF8',
      badgeTextLight: '#312E81',
      badgeTextDark: '#C7D2FE',
    },
  },
  {
    keywords: ['indodax'],
    theme: {
      accentLight: '#0284C7',
      accentDark: '#38BDF8',
      badgeTextLight: '#075985',
      badgeTextDark: '#BAE6FD',
    },
  },
  {
    keywords: ['binance'],
    theme: {
      accentLight: '#B45309',
      accentDark: '#FBBF24',
      badgeTextLight: '#78350F',
      badgeTextDark: '#FDE68A',
    },
  },
  {
    keywords: ['pegadaian'],
    theme: {
      accentLight: '#047857',
      accentDark: '#34D399',
      badgeTextLight: '#064E3B',
      badgeTextDark: '#A7F3D0',
    },
  },
  {
    keywords: ['reksadana'],
    theme: {
      accentLight: '#0F766E',
      accentDark: '#2DD4BF',
      badgeTextLight: '#115E59',
      badgeTextDark: '#99F6E4',
    },
  },
  {
    keywords: ['warteg', 'cash', 'dompet'],
    theme: {
      accentLight: '#9B4500',
      accentDark: '#FDBA74',
      badgeTextLight: '#7C2D12',
      badgeTextDark: '#FED7AA',
    },
  },
];

const INSTITUTION_PALETTE: InstitutionColorTheme[] = [
  { accentLight: '#0284C7', accentDark: '#38BDF8', badgeTextLight: '#075985', badgeTextDark: '#BAE6FD' },
  { accentLight: '#059669', accentDark: '#34D399', badgeTextLight: '#065F46', badgeTextDark: '#A7F3D0' },
  { accentLight: '#4F46E5', accentDark: '#818CF8', badgeTextLight: '#312E81', badgeTextDark: '#C7D2FE' },
  { accentLight: '#D97706', accentDark: '#FBBF24', badgeTextLight: '#92400E', badgeTextDark: '#FDE68A' },
  { accentLight: '#DB2777', accentDark: '#F472B6', badgeTextLight: '#9D174D', badgeTextDark: '#FBCFE8' },
  { accentLight: '#0F766E', accentDark: '#2DD4BF', badgeTextLight: '#115E59', badgeTextDark: '#99F6E4' },
  { accentLight: '#7C3AED', accentDark: '#A78BFA', badgeTextLight: '#5B21B6', badgeTextDark: '#DDD6FE' },
  { accentLight: '#EA580C', accentDark: '#FB923C', badgeTextLight: '#9A3412', badgeTextDark: '#FED7AA' },
  { accentLight: '#2563EB', accentDark: '#60A5FA', badgeTextLight: '#1E40AF', badgeTextDark: '#BFDBFE' },
  { accentLight: '#BE123C', accentDark: '#FB7185', badgeTextLight: '#881337', badgeTextDark: '#FECDD3' },
  { accentLight: '#65A30D', accentDark: '#A3E635', badgeTextLight: '#3F6212', badgeTextDark: '#D9F99D' },
  { accentLight: '#9B4500', accentDark: '#FDBA74', badgeTextLight: '#7C2D12', badgeTextDark: '#FED7AA' },
];

export function normalizeInstitutionKey(institution?: string): string {
  if (!institution) return '';
  return institution.trim().toLowerCase().replace(/\s+/g, ' ');
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function hashString(input: string): number {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) + hash + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getWealthAccountColor(
  institution?: string,
  group: WealthGroup = 'cash'
): InstitutionColorTheme {
  const key = normalizeInstitutionKey(institution);
  if (!key) {
    return GROUP_FALLBACK_THEMES[group] ?? GROUP_FALLBACK_THEMES.cash;
  }

  for (const preset of INSTITUTION_PRESETS) {
    for (const kw of preset.keywords) {
      if (key === kw || key.split(/[\s\-_/.,]+/).includes(kw)) {
        return preset.theme;
      }
    }
  }

  for (const preset of INSTITUTION_PRESETS) {
    for (const kw of preset.keywords) {
      if (kw.length >= 3 && key.includes(kw)) {
        return preset.theme;
      }
    }
  }

  const index = hashString(key) % INSTITUTION_PALETTE.length;
  return INSTITUTION_PALETTE[index];
}

export function getAccountCardStyle(
  colorTheme: InstitutionColorTheme,
  mode: 'light' | 'dark'
): {
  cardStyle: CSSProperties;
  badgeStyle: CSSProperties;
  dotColor: string;
} {
  const isDark = mode === 'dark';
  const accent = isDark ? colorTheme.accentDark : colorTheme.accentLight;
  const badgeText = isDark ? colorTheme.badgeTextDark : colorTheme.badgeTextLight;

  const cardStyle: CSSProperties = {
    backgroundImage: isDark
      ? `linear-gradient(135deg, ${hexToRgba(accent, 0.16)} 0%, ${hexToRgba(accent, 0.05)} 100%)`
      : `linear-gradient(135deg, ${hexToRgba(accent, 0.1)} 0%, ${hexToRgba(accent, 0.03)} 100%)`,
    borderColor: hexToRgba(accent, isDark ? 0.36 : 0.28),
    borderLeftWidth: '4px',
    borderLeftColor: accent,
  };

  const badgeStyle: CSSProperties = {
    backgroundColor: hexToRgba(accent, isDark ? 0.22 : 0.14),
    color: badgeText,
    borderColor: hexToRgba(accent, isDark ? 0.38 : 0.26),
  };

  return {
    cardStyle,
    badgeStyle,
    dotColor: accent,
  };
}

