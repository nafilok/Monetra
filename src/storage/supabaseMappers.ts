import type {
  AdditionalIncomeTarget,
  AllocationRule,
  Category,
  Expense,
  Income,
  IncomeType,
  RealizedMonthRecord,
  WealthAccount,
  WealthBalanceLog,
  WealthGroup,
  WealthSnapshot,
} from '../types/finance';

export type NumericLike = number | string | null | undefined;

function toInt(val: NumericLike, fallback = 0): number {
  if (val === null || val === undefined || val === '') return fallback;
  const num = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(num) ? Math.round(num) : fallback;
}

function toOptInt(val: NumericLike): number | undefined {
  if (val === null || val === undefined || val === '') return undefined;
  const num = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(num) ? Math.round(num) : undefined;
}

export interface SettingsRow {
  user_id: string;
  invest_percent_from_fixed_savings: NumericLike;
  savings_percent_from_fixed_savings: NumericLike;
  additional_income_target: AdditionalIncomeTarget;
  monthly_budget_cap: NumericLike;
  monthly_budget_caps?: Record<string, NumericLike> | null;
  monthly_category_budgets?: Record<string, Record<string, NumericLike>> | null;
  auto_carry_fixed_income: boolean;
  auto_carried_months: string[] | null;
  updated_at?: string;
}

export interface CategoryRow {
  user_id: string;
  id: string;
  name: string;
  icon: string;
  color: string;
  is_custom: boolean;
  is_archived: boolean;
  monthly_budget: NumericLike;
  sort_order: NumericLike;
  created_at?: string;
}

export interface IncomeRow {
  user_id: string;
  id: string;
  date: string;
  month_key: string;
  amount: NumericLike;
  type: IncomeType;
  source: string;
  note: string | null;
  is_recurring: boolean;
  created_at: string;
}

export interface ExpenseRow {
  user_id: string;
  id: string;
  date: string;
  time: string | null;
  month_key: string;
  amount: NumericLike;
  category_id: string;
  note: string | null;
  created_at: string;
}

export interface WealthAccountRow {
  user_id: string;
  id: string;
  name: string;
  group_type: WealthGroup;
  balance: NumericLike;
  institution: string | null;
  updated_at: string;
}

export interface WealthSnapshotRow {
  user_id: string;
  month_key: string;
  total_assets: NumericLike;
  total_liabilities: NumericLike;
  net_worth: NumericLike;
  updated_at?: string;
}

export interface WealthLogRow {
  user_id: string;
  id: string;
  account_id: string;
  account_name: string;
  previous_balance: NumericLike;
  new_balance: NumericLike;
  delta: NumericLike;
  reason: string;
  month_key: string | null;
  created_at: string;
}

export interface RealizedMonthRow {
  user_id: string;
  month_key: string;
  invest_amount: NumericLike;
  savings_amount: NumericLike;
  invest_account_id: string;
  savings_account_id: string;
  realized_at: string;
}

function sanitizeBudgetCaps(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw as Record<string, NumericLike>)) {
    const num = toOptInt(val);
    if (num && num > 0 && /^\d{4}-\d{2}$/.test(key)) {
      result[key] = num;
    }
  }
  return result;
}

function sanitizeMonthlyCategoryBudgets(raw: unknown): Record<string, Record<string, number>> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, Record<string, number>> = {};
  for (const [monthKey, catMap] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}$/.test(monthKey) || !catMap || typeof catMap !== 'object' || Array.isArray(catMap)) {
      continue;
    }
    const cleanCats: Record<string, number> = {};
    for (const [catId, val] of Object.entries(catMap as Record<string, NumericLike>)) {
      const num = toOptInt(val);
      if (catId && num && num > 0) {
        cleanCats[catId] = num;
      }
    }
    if (Object.keys(cleanCats).length > 0) {
      result[monthKey] = cleanCats;
    }
  }
  return result;
}

// --- Settings ---
export function toSettingsRow(
  userId: string,
  rule: AllocationRule,
  autoCarriedMonths: string[]
): SettingsRow {
  return {
    user_id: userId,
    invest_percent_from_fixed_savings: Math.round(rule.investPercentFromFixedSavings),
    savings_percent_from_fixed_savings: Math.round(rule.savingsPercentFromFixedSavings),
    additional_income_target: rule.additionalIncomeTarget,
    monthly_budget_cap:
      rule.monthlyBudgetCap && rule.monthlyBudgetCap > 0
        ? Math.round(rule.monthlyBudgetCap)
        : null,
    monthly_budget_caps: sanitizeBudgetCaps(rule.monthlyBudgetCaps),
    monthly_category_budgets: sanitizeMonthlyCategoryBudgets(rule.monthlyCategoryBudgets),
    auto_carry_fixed_income: Boolean(rule.autoCarryFixedIncome),
    auto_carried_months: autoCarriedMonths,
    updated_at: new Date().toISOString(),
  };
}

export function fromSettingsRow(row: SettingsRow): {
  allocationRule: AllocationRule;
  autoCarriedMonths: string[];
} {
  const caps = sanitizeBudgetCaps(row.monthly_budget_caps);
  const categoryBudgets = sanitizeMonthlyCategoryBudgets(row.monthly_category_budgets);
  return {
    allocationRule: {
      investPercentFromFixedSavings: toInt(row.invest_percent_from_fixed_savings, 75),
      savingsPercentFromFixedSavings: toInt(row.savings_percent_from_fixed_savings, 25),
      additionalIncomeTarget: row.additional_income_target ?? 'invest',
      monthlyBudgetCap: toOptInt(row.monthly_budget_cap),
      ...(Object.keys(caps).length > 0 ? { monthlyBudgetCaps: caps } : {}),
      ...(Object.keys(categoryBudgets).length > 0
        ? { monthlyCategoryBudgets: categoryBudgets }
        : {}),
      autoCarryFixedIncome: Boolean(row.auto_carry_fixed_income),
    },
    autoCarriedMonths: Array.isArray(row.auto_carried_months) ? row.auto_carried_months : [],
  };
}

// --- Categories ---
export function toCategoryRow(userId: string, cat: Category, sortOrder: number): CategoryRow {
  return {
    user_id: userId,
    id: cat.id,
    name: cat.name,
    icon: cat.icon,
    color: cat.color,
    is_custom: Boolean(cat.isCustom),
    is_archived: Boolean(cat.isArchived),
    monthly_budget:
      cat.monthlyBudget && cat.monthlyBudget > 0 ? Math.round(cat.monthlyBudget) : null,
    sort_order: sortOrder,
  };
}

export function fromCategoryRow(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    isCustom: Boolean(row.is_custom),
    isArchived: Boolean(row.is_archived),
    monthlyBudget: toOptInt(row.monthly_budget),
  };
}

// --- Incomes ---
export function toIncomeRow(userId: string, inc: Income): IncomeRow {
  return {
    user_id: userId,
    id: inc.id,
    date: inc.date,
    month_key: inc.monthKey,
    amount: Math.round(inc.amount),
    type: inc.type,
    source: inc.source,
    note: inc.note ?? null,
    is_recurring: Boolean(inc.isRecurring),
    created_at: inc.createdAt,
  };
}

export function fromIncomeRow(row: IncomeRow): Income {
  return {
    id: row.id,
    date: row.date,
    monthKey: row.month_key,
    amount: toInt(row.amount),
    type: row.type,
    source: row.source,
    note: row.note ?? undefined,
    isRecurring: Boolean(row.is_recurring),
    createdAt: row.created_at,
  };
}

// --- Expenses ---
export function toExpenseRow(userId: string, exp: Expense): ExpenseRow {
  return {
    user_id: userId,
    id: exp.id,
    date: exp.date,
    time: exp.time ?? null,
    month_key: exp.monthKey,
    amount: Math.round(exp.amount),
    category_id: exp.categoryId,
    note: exp.note ?? null,
    created_at: exp.createdAt,
  };
}

export function fromExpenseRow(row: ExpenseRow): Expense {
  return {
    id: row.id,
    date: row.date,
    time: row.time ?? undefined,
    monthKey: row.month_key,
    amount: toInt(row.amount),
    categoryId: row.category_id,
    note: row.note ?? undefined,
    createdAt: row.created_at,
  };
}

// --- Wealth Accounts ---
export function toWealthAccountRow(userId: string, acc: WealthAccount): WealthAccountRow {
  return {
    user_id: userId,
    id: acc.id,
    name: acc.name,
    group_type: acc.group,
    balance: Math.round(acc.balance),
    institution: acc.institution ?? null,
    updated_at: acc.updatedAt,
  };
}

export function fromWealthAccountRow(row: WealthAccountRow): WealthAccount {
  return {
    id: row.id,
    name: row.name,
    group: row.group_type,
    balance: toInt(row.balance),
    institution: row.institution ?? undefined,
    updatedAt: row.updated_at,
  };
}

// --- Wealth Snapshots ---
export function toWealthSnapshotRow(userId: string, snap: WealthSnapshot): WealthSnapshotRow {
  return {
    user_id: userId,
    month_key: snap.monthKey,
    total_assets: Math.round(snap.totalAssets),
    total_liabilities: Math.round(snap.totalLiabilities),
    net_worth: Math.round(snap.netWorth),
    updated_at: new Date().toISOString(),
  };
}

export function fromWealthSnapshotRow(row: WealthSnapshotRow): WealthSnapshot {
  return {
    monthKey: row.month_key,
    totalAssets: toInt(row.total_assets),
    totalLiabilities: toInt(row.total_liabilities),
    netWorth: toInt(row.net_worth),
  };
}

// --- Wealth Balance Logs ---
export function toWealthLogRow(userId: string, log: WealthBalanceLog): WealthLogRow {
  return {
    user_id: userId,
    id: log.id,
    account_id: log.accountId,
    account_name: log.accountName,
    previous_balance: Math.round(log.previousBalance),
    new_balance: Math.round(log.newBalance),
    delta: Math.round(log.delta),
    reason: log.reason,
    month_key: log.monthKey ?? null,
    created_at: log.createdAt,
  };
}

export function fromWealthLogRow(row: WealthLogRow): WealthBalanceLog {
  return {
    id: row.id,
    accountId: row.account_id,
    accountName: row.account_name,
    previousBalance: toInt(row.previous_balance),
    newBalance: toInt(row.new_balance),
    delta: toInt(row.delta),
    reason: row.reason,
    monthKey: row.month_key ?? undefined,
    createdAt: row.created_at,
  };
}

// --- Realized Months ---
export function toRealizedMonthRow(
  userId: string,
  rec: RealizedMonthRecord
): RealizedMonthRow {
  return {
    user_id: userId,
    month_key: rec.monthKey,
    invest_amount: Math.round(rec.investAmount),
    savings_amount: Math.round(rec.savingsAmount),
    invest_account_id: rec.investAccountId,
    savings_account_id: rec.savingsAccountId,
    realized_at: rec.realizedAt,
  };
}

export function fromRealizedMonthRow(row: RealizedMonthRow): RealizedMonthRecord {
  return {
    monthKey: row.month_key,
    investAmount: toInt(row.invest_amount),
    savingsAmount: toInt(row.savings_amount),
    investAccountId: row.invest_account_id,
    savingsAccountId: row.savings_account_id,
    realizedAt: row.realized_at,
  };
}
