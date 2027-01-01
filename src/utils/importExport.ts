import { CATEGORY_ALIASES } from '../data/defaultCategories';
import type { Category, Expense, Income, MonetraState } from '../types/finance';
import { generateId, getDaysInMonth } from './format';

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportStateToJSON(state: MonetraState): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadFile(
    `monetra-backup-${dateStamp}.json`,
    JSON.stringify(state, null, 2),
    'application/json;charset=utf-8'
  );
}

export function parseImportedJSON(rawText: string): {
  state?: MonetraState;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText) as Partial<MonetraState>;
    if (!parsed || typeof parsed !== 'object') {
      return { error: 'File does not contain a valid JSON object.' };
    }
    if (!Array.isArray(parsed.expenses) || !Array.isArray(parsed.incomes)) {
      return { error: 'Missing required "incomes" or "expenses" arrays.' };
    }
    if (!Array.isArray(parsed.categories) || parsed.categories.length === 0) {
      return { error: 'Missing required "categories" list.' };
    }
    return {
      state: {
        version: parsed.version ?? 1,
        incomes: parsed.incomes,
        expenses: parsed.expenses,
        categories: parsed.categories,
        allocationRule: parsed.allocationRule ?? {
          investPercentFromFixedSavings: 75,
          savingsPercentFromFixedSavings: 25,
          additionalIncomeTarget: 'invest',
          monthlyBudgetCap: 0,
          autoCarryFixedIncome: false,
        },
        wealthAccounts: Array.isArray(parsed.wealthAccounts) ? parsed.wealthAccounts : [],
        wealthSnapshots: Array.isArray(parsed.wealthSnapshots) ? parsed.wealthSnapshots : [],
        wealthLogs: Array.isArray(parsed.wealthLogs) ? parsed.wealthLogs : [],
        realizedMonths: Array.isArray(parsed.realizedMonths) ? parsed.realizedMonths : [],
        autoCarriedMonths: Array.isArray(parsed.autoCarriedMonths) ? parsed.autoCarriedMonths : [],
      },
    };
  } catch {
    return { error: 'Unable to parse JSON. Please check the file syntax.' };
  }
}

function escapeCSV(value: string | number | undefined): string {
  const s = String(value ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportTransactionsToCSV(
  incomes: Income[],
  expenses: Expense[],
  categories: Category[]
): void {
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const header = ['date', 'type', 'category_or_source', 'income_type', 'amount', 'note'];

  const rows = [
    ...incomes.map((i) => [
      i.date,
      'income',
      escapeCSV(i.source),
      i.type,
      i.amount,
      escapeCSV(i.note),
    ]),
    ...expenses.map((e) => [
      e.date,
      'expense',
      escapeCSV(catMap.get(e.categoryId) ?? 'Others'),
      '',
      e.amount,
      escapeCSV(e.note),
    ]),
  ].sort((a, b) => String(a[0]).localeCompare(String(b[0])));

  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const dateStamp = new Date().toISOString().slice(0, 10);
  downloadFile(`monetra-transactions-${dateStamp}.csv`, `\uFEFF${csv}`, 'text/csv;charset=utf-8');
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNumericCell(raw: string): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/rp/gi, '').replace(/\s+/g, '').replace(/"/g, '');
  if (!cleaned || cleaned === '-' || cleaned === '—') return 0;
  // Handle Indonesian "15.000" or US "15,000"
  const digits = cleaned.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(/[^0-9.-]/g, '');
  const val = Number.parseFloat(digits);
  return Number.isFinite(val) ? Math.round(Math.abs(val)) : 0;
}

export function resolveCategoryId(rawName: string, categories: Category[]): string {
  const normalized = rawName.trim().toLowerCase();
  const exact = categories.find((c) => c.name.toLowerCase() === normalized);
  if (exact) return exact.id;
  const aliasId = CATEGORY_ALIASES[normalized];
  if (aliasId && categories.some((c) => c.id === aliasId)) return aliasId;
  const partial = categories.find(
    (c) =>
      normalized.includes(c.name.toLowerCase()) ||
      c.name.toLowerCase().includes(normalized)
  );
  if (partial) return partial.id;
  return categories.find((c) => c.id === 'cat-others')?.id ?? categories[0]?.id ?? 'cat-others';
}

export interface CSVImportPreview {
  format: 'tabular' | 'matrix';
  incomesToAdd: Income[];
  expensesToAdd: Expense[];
  warnings: string[];
}

/**
 * Auto-detects both standard tabular CSV (date,type,category,amount,note)
 * and Google Sheets monthly matrix CSV (Day, Daily Meals, Jajanan, Self Care, Hiburan...).
 */
export function parseImportedCSV(
  csvText: string,
  categories: Category[],
  fallbackMonthKey: string
): CSVImportPreview {
  const warnings: string[] = [];
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      format: 'tabular',
      incomesToAdd: [],
      expensesToAdd: [],
      warnings: ['CSV file must contain a header row and at least one data row.'],
    };
  }

  const headers = parseCSVLine(lines[0]).map((h) => h.toLowerCase().trim());
  const hasDayCol = headers.some((h) => h === 'day' || h === 'tanggal' || h === 'tgl');
  const hasAmountCol = headers.some((h) => h === 'amount' || h === 'nominal' || h === 'jumlah');
  const hasDateCol = headers.some((h) => h === 'date');

  const incomesToAdd: Income[] = [];
  const expensesToAdd: Expense[] = [];

  // Mode 1: Tabular CSV
  if (hasDateCol && hasAmountCol) {
    const idxDate = headers.findIndex((h) => h === 'date');
    const idxType = headers.findIndex((h) => h === 'type' || h === 'jenis');
    const idxCat = headers.findIndex(
      (h) => h.includes('category') || h.includes('source') || h.includes('kategori')
    );
    const idxIncType = headers.findIndex((h) => h === 'income_type');
    const idxAmt = headers.findIndex((h) => h === 'amount' || h === 'nominal' || h === 'jumlah');
    const idxNote = headers.findIndex((h) => h.includes('note') || h.includes('catatan'));

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCSVLine(lines[i]);
      const rawDate = cols[idxDate] ?? '';
      const dateMatch = rawDate.match(/^(\d{4}-\d{2}-\d{2})/);
      if (!dateMatch) {
        warnings.push(`Row ${i + 1}: invalid date "${rawDate}", skipped.`);
        continue;
      }
      const date = dateMatch[1];
      const amount = parseNumericCell(cols[idxAmt] ?? '');
      if (amount <= 0) {
        warnings.push(`Row ${i + 1}: amount is empty or zero, skipped.`);
        continue;
      }
      const rowType = (cols[idxType] ?? 'expense').toLowerCase();
      const label = cols[idxCat] ?? 'Others';
      const note = idxNote >= 0 ? cols[idxNote] || undefined : undefined;

      if (rowType.includes('inc') || rowType.includes('pendapatan') || rowType.includes('penghasilan')) {
        const incTypeRaw = idxIncType >= 0 ? (cols[idxIncType] ?? '').toLowerCase() : '';
        incomesToAdd.push({
          id: generateId('inc-imp'),
          date,
          monthKey: date.slice(0, 7),
          amount,
          type: incTypeRaw === 'fixed' ? 'fixed' : 'additional',
          source: label || 'Imported Income',
          note,
          createdAt: new Date().toISOString(),
        });
      } else {
        expensesToAdd.push({
          id: generateId('exp-imp'),
          date,
          monthKey: date.slice(0, 7),
          amount,
          categoryId: resolveCategoryId(label, categories),
          note,
          createdAt: new Date().toISOString(),
        });
      }
    }

    return { format: 'tabular', incomesToAdd, expensesToAdd, warnings };
  }

  // Mode 2: Google Sheets Matrix CSV (Day + category columns)
  if (hasDayCol) {
    const idxDay = headers.findIndex((h) => h === 'day' || h === 'tanggal' || h === 'tgl');
    const skipWords = ['per hari', 'total', 'mean', 'average', 'rata', 'note', 'notes', 'catatan', 'keterangan'];
    const catCols = headers
      .map((h, idx) => ({ header: parseCSVLine(lines[0])[idx], lower: h, idx }))
      .filter((col) => col.idx !== idxDay && col.lower.length > 0 && !skipWords.some((sw) => col.lower.includes(sw)));

    const daysInMonth = getDaysInMonth(fallbackMonthKey);

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCSVLine(lines[i]);
      const dayRaw = cols[idxDay] ?? '';
      if (/^(total|mean|average|grand)/i.test(dayRaw)) continue;
      const dayNum = Number.parseInt(dayRaw.replace(/\D/g, ''), 10);
      if (!Number.isFinite(dayNum) || dayNum < 1 || dayNum > daysInMonth) continue;

      const date = `${fallbackMonthKey}-${String(dayNum).padStart(2, '0')}`;
      for (const col of catCols) {
        const amount = parseNumericCell(cols[col.idx] ?? '');
        if (amount > 0) {
          expensesToAdd.push({
            id: generateId('exp-mat'),
            date,
            monthKey: fallbackMonthKey,
            amount,
            categoryId: resolveCategoryId(col.header, categories),
            note: `Imported from ${col.header}`,
            createdAt: new Date().toISOString(),
          });
        }
      }
    }

    if (expensesToAdd.length === 0) {
      warnings.push('No non-zero expense cells detected in the matrix sheet.');
    }

    return { format: 'matrix', incomesToAdd, expensesToAdd, warnings };
  }

  return {
    format: 'tabular',
    incomesToAdd: [],
    expensesToAdd: [],
    warnings: [
      'Unrecognized CSV header. Expected either "date,type,category,amount,note" or a monthly matrix starting with "Day".',
    ],
  };
}
