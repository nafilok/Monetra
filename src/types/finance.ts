export type IncomeType = 'fixed' | 'additional';

export type AdditionalIncomeTarget = 'invest' | 'savings' | 'split';

export type WealthGroup = 'cash' | 'ewallet' | 'emergency' | 'investment' | 'liability';

export type NavTab = 'dashboard' | 'transactions' | 'budget' | 'wealth' | 'analytics';

export interface Income {
  id: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  amount: number;
  type: IncomeType;
  source: string;
  note?: string;
  isRecurring?: boolean;
  createdAt: string;
}

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  monthKey: string; // YYYY-MM
  amount: number;
  categoryId: string;
  note?: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  isCustom: boolean;
  isArchived: boolean;
  monthlyBudget?: number;
}

export interface AllocationRule {
  investPercentFromFixedSavings: number; // default 75
  savingsPercentFromFixedSavings: number; // default 25
  additionalIncomeTarget: AdditionalIncomeTarget; // default 'invest'
  monthlyBudgetCap?: number;
  monthlyBudgetCaps?: Record<string, number>; // per-month overrides keyed by 'YYYY-MM'
  monthlyCategoryBudgets?: Record<string, Record<string, number>>; // per-month custom category overrides
  autoCarryFixedIncome?: boolean;
}

export interface WealthAccount {
  id: string;
  name: string;
  group: WealthGroup;
  balance: number;
  updatedAt: string;
  institution?: string;
}

export interface WealthSnapshot {
  monthKey: string; // YYYY-MM
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
}

export interface WealthBalanceLog {
  id: string;
  accountId: string;
  accountName: string;
  previousBalance: number;
  newBalance: number;
  delta: number;
  reason: string;
  monthKey?: string;
  createdAt: string;
}

export interface RealizedMonthRecord {
  monthKey: string;
  investAmount: number;
  savingsAmount: number;
  investAccountId: string;
  savingsAccountId: string;
  realizedAt: string;
}

export interface MonetraState {
  version: number;
  incomes: Income[];
  expenses: Expense[];
  categories: Category[];
  allocationRule: AllocationRule;
  wealthAccounts: WealthAccount[];
  wealthSnapshots: WealthSnapshot[];
  wealthLogs: WealthBalanceLog[];
  realizedMonths: RealizedMonthRecord[];
  autoCarriedMonths: string[];
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
  onUndo?: () => void;
  undoLabel?: string;
}
