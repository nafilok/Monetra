import { DEFAULT_CATEGORIES } from '../data/defaultCategories';
import { supabase } from '../lib/supabase';
import type {
  AllocationRule,
  Category,
  Expense,
  Income,
  MonetraState,
  RealizedMonthRecord,
  WealthAccount,
  WealthBalanceLog,
  WealthSnapshot,
} from '../types/finance';
import {
  fromCategoryRow,
  fromExpenseRow,
  fromIncomeRow,
  fromRealizedMonthRow,
  fromSettingsRow,
  fromWealthAccountRow,
  fromWealthLogRow,
  fromWealthSnapshotRow,
  toCategoryRow,
  toExpenseRow,
  toIncomeRow,
  toRealizedMonthRow,
  toSettingsRow,
  toWealthAccountRow,
  toWealthLogRow,
  toWealthSnapshotRow,
  type CategoryRow,
  type ExpenseRow,
  type IncomeRow,
  type RealizedMonthRow,
  type SettingsRow,
  type WealthAccountRow,
  type WealthLogRow,
  type WealthSnapshotRow,
} from './supabaseMappers';

const CHUNK_SIZE = 500;

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

async function upsertInChunks(
  table: string,
  rows: Record<string, unknown>[],
  onConflict: string
) {
  if (rows.length === 0) return;
  const client = requireClient();
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const chunk = rows.slice(i, i + CHUNK_SIZE);
    const { error } = await client.from(table).upsert(chunk, { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}

export async function loadCloudState(userId: string): Promise<{
  state: MonetraState;
  isFreshCloudAccount: boolean;
}> {
  const client = requireClient();

  const [
    settingsRes,
    categoriesRes,
    incomesRes,
    expensesRes,
    accountsRes,
    snapshotsRes,
    logsRes,
    realizedRes,
  ] = await Promise.all([
    client.from('monetra_settings').select('*').eq('user_id', userId).maybeSingle(),
    client.from('categories').select('*').eq('user_id', userId).order('sort_order', { ascending: true }),
    client.from('incomes').select('*').eq('user_id', userId).order('date', { ascending: false }),
    client.from('expenses').select('*').eq('user_id', userId).order('date', { ascending: false }),
    client.from('wealth_accounts').select('*').eq('user_id', userId),
    client.from('wealth_snapshots').select('*').eq('user_id', userId).order('month_key', { ascending: true }),
    client.from('wealth_balance_logs').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    client.from('realized_months').select('*').eq('user_id', userId),
  ]);

  const errors = [
    settingsRes.error,
    categoriesRes.error,
    incomesRes.error,
    expensesRes.error,
    accountsRes.error,
    snapshotsRes.error,
    logsRes.error,
    realizedRes.error,
  ].filter(Boolean);

  if (errors.length > 0) {
    throw new Error(errors[0]?.message ?? 'Failed to load data from Supabase.');
  }

  const rawCategories = (categoriesRes.data ?? []) as CategoryRow[];
  const rawIncomes = (incomesRes.data ?? []) as IncomeRow[];
  const rawExpenses = (expensesRes.data ?? []) as ExpenseRow[];
  const rawAccounts = (accountsRes.data ?? []) as WealthAccountRow[];
  const rawSnapshots = (snapshotsRes.data ?? []) as WealthSnapshotRow[];
  const rawLogs = (logsRes.data ?? []) as WealthLogRow[];
  const rawRealized = (realizedRes.data ?? []) as RealizedMonthRow[];

  const defaultRule: AllocationRule = {
    investPercentFromFixedSavings: 75,
    savingsPercentFromFixedSavings: 25,
    additionalIncomeTarget: 'invest',
    monthlyBudgetCap: 0,
    autoCarryFixedIncome: false,
  };

  // Fresh cloud account: seed ONLY the 10 default categories + default settings (no dummy transactions)
  const isFreshCloudAccount =
    rawCategories.length === 0 &&
    rawIncomes.length === 0 &&
    rawExpenses.length === 0 &&
    rawAccounts.length === 0;

  if (isFreshCloudAccount) {
    const cleanCategories = DEFAULT_CATEGORIES.map((c) => ({ ...c }));
    await Promise.all([
      upsertSettings(userId, defaultRule, []),
      upsertInChunks(
        'categories',
        cleanCategories.map((c, idx) => toCategoryRow(userId, c, idx) as unknown as Record<string, unknown>),
        'user_id,id'
      ),
    ]);
    return {
      isFreshCloudAccount: true,
      state: {
        version: 1,
        incomes: [],
        expenses: [],
        categories: cleanCategories,
        allocationRule: defaultRule,
        wealthAccounts: [],
        wealthSnapshots: [],
        wealthLogs: [],
        realizedMonths: [],
        autoCarriedMonths: [],
      },
    };
  }

  const parsedSettings = settingsRes.data
    ? fromSettingsRow(settingsRes.data as SettingsRow)
    : { allocationRule: defaultRule, autoCarriedMonths: [] };

  return {
    isFreshCloudAccount: false,
    state: {
      version: 1,
      incomes: rawIncomes.map(fromIncomeRow),
      expenses: rawExpenses.map(fromExpenseRow),
      categories:
        rawCategories.length > 0
          ? rawCategories.map(fromCategoryRow)
          : DEFAULT_CATEGORIES.map((c) => ({ ...c })),
      allocationRule: parsedSettings.allocationRule,
      wealthAccounts: rawAccounts.map(fromWealthAccountRow),
      wealthSnapshots: rawSnapshots.map(fromWealthSnapshotRow),
      wealthLogs: rawLogs.map(fromWealthLogRow),
      realizedMonths: rawRealized.map(fromRealizedMonthRow),
      autoCarriedMonths: parsedSettings.autoCarriedMonths,
    },
  };
}

// --- Settings ---
export async function upsertSettings(
  userId: string,
  rule: AllocationRule,
  autoCarriedMonths: string[]
) {
  const client = requireClient();
  const payload: Record<string, unknown> = { ...toSettingsRow(userId, rule, autoCarriedMonths) };
  const optionalCols = ['monthly_category_budgets', 'monthly_budget_caps'];

  for (let attempt = 0; attempt <= optionalCols.length; attempt++) {
    const { error } = await client
      .from('monetra_settings')
      .upsert(payload, { onConflict: 'user_id' });
    if (!error) return;

    // Graceful fallback if optional migrations (002 / 003) haven't been run yet
    const missingCol = optionalCols.find(
      (col) => col in payload && error.message.includes(col)
    );
    if (!missingCol) {
      throw new Error(`monetra_settings: ${error.message}`);
    }
    delete payload[missingCol];
  }
}

// --- Categories ---
export async function upsertCategory(userId: string, category: Category, sortOrder = 0) {
  const client = requireClient();
  const { error } = await client
    .from('categories')
    .upsert(toCategoryRow(userId, category, sortOrder), { onConflict: 'user_id,id' });
  if (error) throw new Error(`categories: ${error.message}`);
}

// --- Incomes ---
export async function upsertIncome(userId: string, income: Income) {
  const client = requireClient();
  const { error } = await client
    .from('incomes')
    .upsert(toIncomeRow(userId, income), { onConflict: 'user_id,id' });
  if (error) throw new Error(`incomes: ${error.message}`);
}

export async function upsertIncomesBulk(userId: string, incomes: Income[]) {
  await upsertIncomesChunks(userId, incomes);
}

async function upsertIncomesChunks(userId: string, incomes: Income[]) {
  await upsertInChunks(
    'incomes',
    incomes.map((i) => toIncomeRow(userId, i) as unknown as Record<string, unknown>),
    'user_id,id'
  );
}

export async function deleteCloudIncome(userId: string, id: string) {
  const client = requireClient();
  const { error } = await client.from('incomes').delete().eq('user_id', userId).eq('id', id);
  if (error) throw new Error(`incomes: ${error.message}`);
}

// --- Expenses ---
export async function upsertExpense(userId: string, expense: Expense) {
  const client = requireClient();
  const { error } = await client
    .from('expenses')
    .upsert(toExpenseRow(userId, expense), { onConflict: 'user_id,id' });
  if (error) throw new Error(`expenses: ${error.message}`);
}

export async function upsertExpensesBulk(userId: string, expenses: Expense[]) {
  await upsertInChunks(
    'expenses',
    expenses.map((e) => toExpenseRow(userId, e) as unknown as Record<string, unknown>),
    'user_id,id'
  );
}

export async function deleteCloudExpense(userId: string, id: string) {
  const client = requireClient();
  const { error } = await client.from('expenses').delete().eq('user_id', userId).eq('id', id);
  if (error) throw new Error(`expenses: ${error.message}`);
}

// --- Wealth Accounts ---
export async function upsertWealthAccount(userId: string, account: WealthAccount) {
  const client = requireClient();
  const { error } = await client
    .from('wealth_accounts')
    .upsert(toWealthAccountRow(userId, account), { onConflict: 'user_id,id' });
  if (error) throw new Error(`wealth_accounts: ${error.message}`);
}

export async function deleteCloudWealthAccount(userId: string, id: string) {
  const client = requireClient();
  const { error } = await client.from('wealth_accounts').delete().eq('user_id', userId).eq('id', id);
  if (error) throw new Error(`wealth_accounts: ${error.message}`);
}

// --- Wealth Snapshots ---
export async function upsertWealthSnapshot(userId: string, snapshot: WealthSnapshot) {
  const client = requireClient();
  const { error } = await client
    .from('wealth_snapshots')
    .upsert(toWealthSnapshotRow(userId, snapshot), { onConflict: 'user_id,month_key' });
  if (error) throw new Error(`wealth_snapshots: ${error.message}`);
}

// --- Wealth Balance Logs ---
export async function insertWealthLog(userId: string, log: WealthBalanceLog) {
  const client = requireClient();
  const { error } = await client
    .from('wealth_balance_logs')
    .upsert(toWealthLogRow(userId, log), { onConflict: 'user_id,id' });
  if (error) throw new Error(`wealth_balance_logs: ${error.message}`);
}

// --- Realized Months ---
export async function upsertRealizedMonth(userId: string, record: RealizedMonthRecord) {
  const client = requireClient();
  const { error } = await client
    .from('realized_months')
    .upsert(toRealizedMonthRow(userId, record), { onConflict: 'user_id,month_key' });
  if (error) throw new Error(`realized_months: ${error.message}`);
}

/**
 * Replaces the user's entire cloud dataset with `state`.
 * Used for JSON backup import, Reset to Empty, Reload Demo, and "Upload Local Data to Cloud".
 */
export async function replaceCloudState(userId: string, state: MonetraState): Promise<void> {
  const client = requireClient();

  const tablesToClear = [
    'expenses',
    'incomes',
    'categories',
    'wealth_balance_logs',
    'wealth_snapshots',
    'realized_months',
    'wealth_accounts',
  ];

  const deleteResults = await Promise.all(
    tablesToClear.map((t) => client.from(t).delete().eq('user_id', userId))
  );
  const firstDeleteErr = deleteResults.find((r) => r.error)?.error;
  if (firstDeleteErr) {
    throw new Error(`Clear failed: ${firstDeleteErr.message}`);
  }

  await upsertSettings(userId, state.allocationRule, state.autoCarriedMonths);

  await Promise.all([
    upsertInChunks(
      'categories',
      state.categories.map((c, idx) => toCategoryRow(userId, c, idx) as unknown as Record<string, unknown>),
      'user_id,id'
    ),
    upsertIncomesChunks(userId, state.incomes),
    upsertExpensesBulk(userId, state.expenses),
    upsertInChunks(
      'wealth_accounts',
      state.wealthAccounts.map((a) => toWealthAccountRow(userId, a) as unknown as Record<string, unknown>),
      'user_id,id'
    ),
    upsertInChunks(
      'wealth_snapshots',
      state.wealthSnapshots.map((s) => toWealthSnapshotRow(userId, s) as unknown as Record<string, unknown>),
      'user_id,month_key'
    ),
    upsertInChunks(
      'wealth_balance_logs',
      state.wealthLogs.map((l) => toWealthLogRow(userId, l) as unknown as Record<string, unknown>),
      'user_id,id'
    ),
    upsertInChunks(
      'realized_months',
      state.realizedMonths.map((r) => toRealizedMonthRow(userId, r) as unknown as Record<string, unknown>),
      'user_id,month_key'
    ),
  ]);
}
