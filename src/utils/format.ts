const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export interface FormatIDROptions {
  showSign?: boolean;
  compact?: boolean;
  symbol?: boolean;
}

/**
 * Formats a number in Indonesian Rupiah style: Rp 15.000 / -Rp 157.217.
 */
export function formatIDR(amount: number, options: FormatIDROptions = {}): string {
  const { showSign = false, compact = false, symbol = true } = options;
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const isNegative = safe < 0;
  const abs = Math.abs(safe);

  const prefix = isNegative ? '-' : showSign && safe > 0 ? '+' : '';
  const unit = symbol ? 'Rp ' : '';

  if (compact) {
    if (abs >= 1_000_000_000) {
      return `${prefix}${unit}${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
    }
    if (abs >= 1_000_000) {
      const m = abs / 1_000_000;
      const formatted = m >= 10 ? m.toFixed(1) : m.toFixed(2).replace(/0$/, '').replace(/\.0$/, '');
      return `${prefix}${unit}${formatted.replace('.', ',')}jt`;
    }
    if (abs >= 1_000) {
      return `${prefix}${unit}${Math.round(abs / 1_000)}rb`;
    }
  }

  const formattedNum = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${prefix}${unit}${formattedNum}`;
}

export function formatRupiahInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  const trimmed = digits.replace(/^0+(?=\d)/, '');
  return trimmed.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseRupiahInput(formatted: string): number {
  const digits = formatted.replace(/\D/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(decimals)}%`;
}

export function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return 30;
  return new Date(y, m, 0).getDate();
}

export function getFirstWeekdayMondayIndex(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return 0;
  // JS getDay(): 0=Sun..6=Sat -> Monday-first: 0=Mon..6=Sun
  return (new Date(y, m - 1, 1).getDay() + 6) % 7;
}

export function formatMonthLabel(monthKey: string, short = false): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return monthKey;
  return `${short ? SHORT_MONTH_NAMES[m - 1] : MONTH_NAMES[m - 1]} ${y}`;
}

export function getShortMonthName(monthIndex1Based: number): string {
  return SHORT_MONTH_NAMES[monthIndex1Based - 1] ?? '';
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getMonthKeyFromDate(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function formatDayHeader(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' });
  const month = SHORT_MONTH_NAMES[m - 1];
  return `${weekday}, ${d} ${month} ${y}`;
}

export function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return `${String(d).padStart(2, '0')} ${SHORT_MONTH_NAMES[m - 1]}`;
}

export function getLocalTodayDateString(referenceDate = new Date()): string {
  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const d = String(referenceDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultDateForMonth(monthKey: string, referenceDate = new Date()): string {
  const refMonth = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, '0')}`;
  if (monthKey === refMonth) {
    return getLocalTodayDateString(referenceDate);
  }
  const days = getDaysInMonth(monthKey);
  return `${monthKey}-${String(days).padStart(2, '0')}`;
}

export function formatTimestamp(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
