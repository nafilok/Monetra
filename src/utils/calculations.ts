import type {
  AllocationRule,
  Category,
  Expense,
  Income,
  WealthAccount,
  WealthSnapshot,
} from '../types/finance';
import { getDaysInMonth, getShortMonthName } from './format';

export interface MonthlyIncomeSummary {
  total: number;
  fixed: number;
  additional: number;
  fixedPct: number;
  additionalPct: number;
  count: number;
  entries: Income[];
}

export interface DaySummary {
  day: number;
  date: string;
  total: number;
  count: number;
  tier: 0 | 1 | 2 | 3 | 4; // 0 = no-spend day
}

export interface MonthlyExpenseSummary {
  total: number;
  count: number;
  daysInMonth: number;
  dailyMap: Record<number, Expense[]>;
  dailyTotals: DaySummary[];
  dailyMean: number;
  activeDaysCount: number;
  noSpendDaysCount: number;
  highestDay: {
    day: number;
    date: string;
    total: number;
    topCategoryId?: string;
    topNote?: string;
  } | null;
  entries: Expense[];
}

export interface CashflowSummary {
  totalIncome: number;
  fixedIncome: number;
  additionalIncome: number;
  totalExpenses: number;
  netCashflow: number;
  fixedNetSavings: number;
  savingsRate: number;
}

export interface SurplusAllocationResult {
  totalSurplus: number;
  fixedNetSavings: number;
  additionalIncome: number;
  investAmount: number;
  savingsAmount: number;
  realizableInvest: number;
  realizableSavings: number;
  isDeficit: boolean;
  fixedDeficitOffsetByAdditional: boolean;
}

export type BudgetStatus = 'safe' | 'warning' | 'overbudget' | 'unbudgeted';

export interface CategoryBudgetRow {
  category: Category;
  spent: number;
  budget: number;
  recommendedBudget: number;
  isCustomBudget: boolean;
  remaining: number;
  percent: number;
  status: BudgetStatus;
  txCount: number;
}

export interface AdaptiveCategoryBudgetsResult {
  budgetsByCategory: Record<string, number>;
  recommendedByCategory: Record<string, number>;
  customCategoryIds: Set<string>;
  totalAllocated: number;
  unallocatedBudget: number;
  usesHistoricalWeights: boolean;
}

export interface BudgetSummary {
  monthlyCap: number;
  defaultCap: number;
  isCustomMonthCap: boolean;
  totalSpent: number;
  remainingBudget: number;
  percentUsed: number;
  status: BudgetStatus;
  remainingDays: number;
  daysInMonth: number;
  isClosedMonth: boolean;
  dailySafeToSpend: number;
  totalAllocatedCategoryBudgets: number;
  unallocatedBudget: number;
  customCategoryCount: number;
  usesHistoricalWeights: boolean;
  categoryRows: CategoryBudgetRow[];
  counts: {
    safe: number;
    warning: number;
    overbudget: number;
    unbudgeted: number;
  };
}

export interface CategoryAnalyticsRow {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  total: number;
  percentage: number;
  count: number;
  meanPerTx: number;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  label: string;
  income: number;
  fixedIncome: number;
  additionalIncome: number;
  expenses: number;
  surplus: number;
  savingsRate: number;
}

export interface AnnualSummary {
  year: number;
  totalIncome: number;
  totalFixedIncome: number;
  totalAdditionalIncome: number;
  totalExpenses: number;
  totalAccumulatedSavings: number;
  avgMonthlySavings: number;
  avgAnnualSavingsRate: number;
  activeMonthCount: number;
}

export interface NetWorthSummary {
  totalLiquid: number;
  totalCash: number;
  totalEwallet: number;
  totalEmergency: number;
  totalInvestment: number;
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  liquidPct: number;
  investmentPct: number;
  momDelta: number;
  momDeltaPct: number;
  grouped: {
    cash: WealthAccount[];
    ewallet: WealthAccount[];
    emergency: WealthAccount[];
    investment: WealthAccount[];
    liability: WealthAccount[];
  };
}

export function getMonthlyIncomeSummary(incomes: Income[], monthKey: string): MonthlyIncomeSummary {
  const entries = incomes
    .filter((i) => i.monthKey === monthKey)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

  let fixed = 0;
  let additional = 0;
  for (const item of entries) {
    if (item.type === 'fixed') fixed += item.amount;
    else additional += item.amount;
  }
  const total = fixed + additional;

  return {
    total,
    fixed,
    additional,
    fixedPct: total > 0 ? (fixed / total) * 100 : 0,
    additionalPct: total > 0 ? (additional / total) * 100 : 0,
    count: entries.length,
    entries,
  };
}

export function getMonthlyExpenseSummary(expenses: Expense[], monthKey: string): MonthlyExpenseSummary {
  const entries = expenses
    .filter((e) => e.monthKey === monthKey)
    .sort((a, b) => b.date.localeCompare(a.date) || (b.time ?? '').localeCompare(a.time ?? ''));

  const daysInMonth = getDaysInMonth(monthKey);
  const dailyMap: Record<number, Expense[]> = {};
  for (let d = 1; d <= daysInMonth; d++) {
    dailyMap[d] = [];
  }

  let total = 0;
  for (const e of entries) {
    total += e.amount;
    const day = Number(e.date.slice(8, 10));
    if (day >= 1 && day <= daysInMonth) {
      dailyMap[day].push(e);
    }
  }

  const positiveTotals: number[] = [];
  let highestDay: MonthlyExpenseSummary['highestDay'] = null;

  const rawDays = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const date = `${monthKey}-${String(day).padStart(2, '0')}`;
    const list = dailyMap[day];
    const dayTotal = list.reduce((sum, item) => sum + item.amount, 0);
    if (dayTotal > 0) {
      positiveTotals.push(dayTotal);
      if (!highestDay || dayTotal > highestDay.total) {
        const catSums = new Map<string, number>();
        for (const item of list) {
          catSums.set(item.categoryId, (catSums.get(item.categoryId) ?? 0) + item.amount);
        }
        let topCategoryId: string | undefined;
        let maxCatSum = -1;
        for (const [cid, sum] of catSums.entries()) {
          if (sum > maxCatSum) {
            maxCatSum = sum;
            topCategoryId = cid;
          }
        }
        const sortedList = [...list].sort((a, b) => b.amount - a.amount);
        const largestInTopCat = sortedList.find((tx) => tx.categoryId === topCategoryId && tx.note);
        const largestAnnotated = sortedList.find((tx) => tx.note);
        highestDay = {
          day,
          date,
          total: dayTotal,
          topCategoryId,
          topNote: (largestInTopCat ?? largestAnnotated)?.note || undefined,
        };
      }
    }
    return { day, date, total: dayTotal, count: list.length };
  });

  const maxSpend = positiveTotals.length > 0 ? Math.max(...positiveTotals) : 0;

  const dailyTotals: DaySummary[] = rawDays.map((d) => {
    let tier: 0 | 1 | 2 | 3 | 4 = 0;
    if (d.total > 0 && maxSpend > 0) {
      const ratio = d.total / maxSpend;
      if (ratio <= 0.25) tier = 1;
      else if (ratio <= 0.5) tier = 2;
      else if (ratio <= 0.75) tier = 3;
      else tier = 4;
    }
    return { ...d, tier };
  });

  const activeDaysCount = positiveTotals.length;
  const noSpendDaysCount = daysInMonth - activeDaysCount;
  const dailyMean = daysInMonth > 0 ? total / daysInMonth : 0;

  return {
    total,
    count: entries.length,
    daysInMonth,
    dailyMap,
    dailyTotals,
    dailyMean,
    activeDaysCount,
    noSpendDaysCount,
    highestDay,
    entries,
  };
}

export function getCashflowSummary(
  incomes: Income[],
  expenses: Expense[],
  monthKey: string
): CashflowSummary {
  const inc = getMonthlyIncomeSummary(incomes, monthKey);
  const exp = getMonthlyExpenseSummary(expenses, monthKey);
  const netCashflow = inc.total - exp.total;
  const fixedNetSavings = inc.fixed - exp.total;
  const savingsRate = inc.total > 0 ? (netCashflow / inc.total) * 100 : 0;

  return {
    totalIncome: inc.total,
    fixedIncome: inc.fixed,
    additionalIncome: inc.additional,
    totalExpenses: exp.total,
    netCashflow,
    fixedNetSavings,
    savingsRate,
  };
}

export function getSurplusAllocation(
  cashflow: CashflowSummary,
  rule: AllocationRule
): SurplusAllocationResult {
  const investPct = Math.max(0, Math.min(100, rule.investPercentFromFixedSavings)) / 100;
  const savingsPct = Math.max(0, Math.min(100, rule.savingsPercentFromFixedSavings)) / 100;
  const totalSurplus = cashflow.netCashflow;

  if (totalSurplus <= 0) {
    return {
      totalSurplus,
      fixedNetSavings: cashflow.fixedNetSavings,
      additionalIncome: cashflow.additionalIncome,
      investAmount: Math.round(totalSurplus * investPct),
      savingsAmount: Math.round(totalSurplus * savingsPct),
      realizableInvest: 0,
      realizableSavings: 0,
      isDeficit: true,
      fixedDeficitOffsetByAdditional: false,
    };
  }

  let investAmount = 0;
  let savingsAmount = 0;
  let fixedDeficitOffsetByAdditional = false;

  if (rule.additionalIncomeTarget === 'split') {
    investAmount = Math.round(totalSurplus * investPct);
    savingsAmount = totalSurplus - investAmount;
  } else if (cashflow.fixedNetSavings >= 0) {
    const fixedInvest = Math.round(cashflow.fixedNetSavings * investPct);
    const fixedSave = cashflow.fixedNetSavings - fixedInvest;
    if (rule.additionalIncomeTarget === 'invest') {
      investAmount = fixedInvest + cashflow.additionalIncome;
      savingsAmount = fixedSave;
    } else {
      investAmount = fixedInvest;
      savingsAmount = fixedSave + cashflow.additionalIncome;
    }
  } else {
    // Fixed expenses exceeded fixed income, but additional income kept the month positive.
    fixedDeficitOffsetByAdditional = true;
    const netAvailable = totalSurplus;
    if (rule.additionalIncomeTarget === 'invest') {
      investAmount = netAvailable;
      savingsAmount = 0;
    } else {
      investAmount = 0;
      savingsAmount = netAvailable;
    }
  }

  return {
    totalSurplus,
    fixedNetSavings: cashflow.fixedNetSavings,
    additionalIncome: cashflow.additionalIncome,
    investAmount,
    savingsAmount,
    realizableInvest: Math.max(0, investAmount),
    realizableSavings: Math.max(0, savingsAmount),
    isDeficit: false,
    fixedDeficitOffsetByAdditional,
  };
}

export function getBudgetStatus(spent: number, budget: number): BudgetStatus {
  if (!budget || budget <= 0) return 'unbudgeted';
  const pct = (spent / budget) * 100;
  if (pct >= 100) return 'overbudget';
  if (pct >= 80) return 'warning';
  return 'safe';
}

function distributePool(
  pool: number,
  categoryIds: string[],
  weights: number[]
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const id of categoryIds) result[id] = 0;

  if (pool <= 0 || categoryIds.length === 0) return result;

  const cleanPool = Math.floor(pool);
  const step = cleanPool >= 500000 ? 5000 : cleanPool >= 50000 ? 1000 : 1;
  const totalUnits = Math.floor(cleanPool / step);
  if (totalUnits <= 0) return result;

  const weightSum = weights.reduce((s, w) => s + (w > 0 ? w : 0), 0);
  const normalizedWeights =
    weightSum > 0
      ? weights.map((w) => (w > 0 ? w : 0) / weightSum)
      : weights.map(() => 1 / categoryIds.length);

  const floors = normalizedWeights.map((share, idx) => {
    const exact = totalUnits * share;
    const base = Math.floor(exact);
    return {
      idx,
      id: categoryIds[idx],
      base,
      remainder: exact - base,
      weight: normalizedWeights[idx],
    };
  });

  let unitsLeft = totalUnits - floors.reduce((s, f) => s + f.base, 0);

  const byRemainder = [...floors].sort((a, b) => {
    if (b.remainder !== a.remainder) return b.remainder - a.remainder;
    if (b.weight !== a.weight) return b.weight - a.weight;
    return a.idx - b.idx;
  });

  for (let i = 0; i < byRemainder.length && unitsLeft > 0; i++) {
    byRemainder[i].base += 1;
    unitsLeft -= 1;
  }

  for (const item of floors) {
    result[item.id] = item.base * step;
  }

  return result;
}

export function computeAdaptiveCategoryBudgets(
  activeCategories: Category[],
  allExpenses: Expense[],
  monthKey: string,
  monthlyCap: number,
  monthCustomOverrides?: Record<string, number>
): AdaptiveCategoryBudgetsResult {
  if (activeCategories.length === 0) {
    return {
      budgetsByCategory: {},
      recommendedByCategory: {},
      customCategoryIds: new Set<string>(),
      totalAllocated: 0,
      unallocatedBudget: Math.max(0, Math.round(monthlyCap)),
      usesHistoricalWeights: false,
    };
  }

  const positiveBaselines = activeCategories
    .map((c) => c.monthlyBudget ?? 0)
    .filter((b) => b > 0);
  const fallbackBaseline =
    positiveBaselines.length > 0
      ? positiveBaselines.reduce((s, v) => s + v, 0) / positiveBaselines.length
      : 250000;

  const rawBaselines = activeCategories.map((c) =>
    c.monthlyBudget && c.monthlyBudget > 0 ? c.monthlyBudget : fallbackBaseline
  );
  const baselineTotal = rawBaselines.reduce((s, v) => s + v, 0);
  const baselineShares = rawBaselines.map((v) =>
    baselineTotal > 0 ? v / baselineTotal : 1 / activeCategories.length
  );

  // Prior-month historical spending strictly before active monthKey
  const activeIdSet = new Set(activeCategories.map((c) => c.id));
  const historicalTotals = new Map<string, number>();
  let totalHistoricalSpend = 0;
  for (const exp of allExpenses) {
    if (exp.monthKey < monthKey && activeIdSet.has(exp.categoryId) && exp.amount > 0) {
      historicalTotals.set(exp.categoryId, (historicalTotals.get(exp.categoryId) ?? 0) + exp.amount);
      totalHistoricalSpend += exp.amount;
    }
  }

  const usesHistoricalWeights = totalHistoricalSpend > 0;
  const finalWeights = activeCategories.map((cat, idx) => {
    if (!usesHistoricalWeights) return baselineShares[idx];
    const histShare = (historicalTotals.get(cat.id) ?? 0) / totalHistoricalSpend;
    return 0.7 * histShare + 0.3 * baselineShares[idx];
  });

  const safeCap = Math.max(0, Math.round(monthlyCap));
  const allIds = activeCategories.map((c) => c.id);
  const recommendedByCategory = distributePool(safeCap, allIds, finalWeights);

  const customCategoryIds = new Set<string>();
  const budgetsByCategory: Record<string, number> = {};
  const autoIds: string[] = [];
  const autoWeights: number[] = [];
  let customSum = 0;

  activeCategories.forEach((cat, idx) => {
    const rawOverride = monthCustomOverrides?.[cat.id];
    if (rawOverride !== undefined && Number.isFinite(rawOverride) && rawOverride > 0) {
      const amount = Math.round(rawOverride);
      customCategoryIds.add(cat.id);
      budgetsByCategory[cat.id] = amount;
      customSum += amount;
    } else {
      autoIds.push(cat.id);
      autoWeights.push(finalWeights[idx]);
    }
  });

  const remainingPool = Math.max(0, safeCap - customSum);
  const autoAllocated = distributePool(remainingPool, autoIds, autoWeights);
  for (const id of autoIds) {
    budgetsByCategory[id] = autoAllocated[id] ?? 0;
  }

  const totalAllocated = allIds.reduce((sum, id) => sum + (budgetsByCategory[id] ?? 0), 0);

  return {
    budgetsByCategory,
    recommendedByCategory,
    customCategoryIds,
    totalAllocated,
    unallocatedBudget: safeCap - totalAllocated,
    usesHistoricalWeights,
  };
}

export function getBudgetSummary(
  expenses: Expense[],
  categories: Category[],
  rule: AllocationRule,
  incomeSummary: MonthlyIncomeSummary,
  monthKey: string,
  referenceDate = new Date()
): BudgetSummary {
  const monthExpenses = expenses.filter((e) => e.monthKey === monthKey);
  const totalSpent = monthExpenses.reduce((sum, e) => sum + e.amount, 0);

  const spentByCat: Record<string, { spent: number; count: number }> = {};
  for (const e of monthExpenses) {
    if (!spentByCat[e.categoryId]) spentByCat[e.categoryId] = { spent: 0, count: 0 };
    spentByCat[e.categoryId].spent += e.amount;
    spentByCat[e.categoryId].count += 1;
  }

  const activeCategories = categories.filter((c) => !c.isArchived);
  const sumCategoryBudgets = activeCategories.reduce((sum, c) => sum + (c.monthlyBudget ?? 0), 0);

  const defaultCap =
    rule.monthlyBudgetCap && rule.monthlyBudgetCap > 0
      ? rule.monthlyBudgetCap
      : sumCategoryBudgets > 0
      ? sumCategoryBudgets
      : incomeSummary.fixed;

  const monthOverride = rule.monthlyBudgetCaps?.[monthKey];
  const isCustomMonthCap = Boolean(monthOverride && monthOverride > 0);
  const monthlyCap = isCustomMonthCap ? (monthOverride as number) : defaultCap;

  const adaptive = computeAdaptiveCategoryBudgets(
    activeCategories,
    expenses,
    monthKey,
    monthlyCap,
    rule.monthlyCategoryBudgets?.[monthKey]
  );

  const daysInMonth = getDaysInMonth(monthKey);
  const refMonthKey = `${referenceDate.getFullYear()}-${String(referenceDate.getMonth() + 1).padStart(2, '0')}`;

  let remainingDays = daysInMonth;
  let isClosedMonth = false;
  if (monthKey === refMonthKey) {
    remainingDays = Math.max(1, daysInMonth - referenceDate.getDate() + 1);
  } else if (monthKey < refMonthKey) {
    remainingDays = 1;
    isClosedMonth = true;
  }

  const remainingBudget = monthlyCap - totalSpent;
  const percentUsed = monthlyCap > 0 ? (totalSpent / monthlyCap) * 100 : 0;
  const dailySafeToSpend = monthlyCap > 0 ? Math.max(0, remainingBudget) / remainingDays : 0;

  const counts = { safe: 0, warning: 0, overbudget: 0, unbudgeted: 0 };

  const categoryRows: CategoryBudgetRow[] = activeCategories
    .map((category) => {
      const stats = spentByCat[category.id] ?? { spent: 0, count: 0 };
      const budget = adaptive.budgetsByCategory[category.id] ?? 0;
      const recommendedBudget = adaptive.recommendedByCategory[category.id] ?? 0;
      const isCustomBudget = adaptive.customCategoryIds.has(category.id);
      const status = getBudgetStatus(stats.spent, budget);
      counts[status] += 1;
      return {
        category,
        spent: stats.spent,
        budget,
        recommendedBudget,
        isCustomBudget,
        remaining: budget - stats.spent,
        percent: budget > 0 ? (stats.spent / budget) * 100 : 0,
        status,
        txCount: stats.count,
      };
    })
    .sort((a, b) => {
      // Surface overbudget & warning first, then spent desc, then budget desc, then name asc
      const rank: Record<BudgetStatus, number> = {
        overbudget: 0,
        warning: 1,
        safe: 2,
        unbudgeted: 3,
      };
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      if (b.spent !== a.spent) return b.spent - a.spent;
      if (b.budget !== a.budget) return b.budget - a.budget;
      return a.category.name.localeCompare(b.category.name);
    });

  return {
    monthlyCap,
    defaultCap,
    isCustomMonthCap,
    totalSpent,
    remainingBudget,
    percentUsed,
    status: getBudgetStatus(totalSpent, monthlyCap),
    remainingDays,
    daysInMonth,
    isClosedMonth,
    dailySafeToSpend,
    totalAllocatedCategoryBudgets: adaptive.totalAllocated,
    unallocatedBudget: adaptive.unallocatedBudget,
    customCategoryCount: adaptive.customCategoryIds.size,
    usesHistoricalWeights: adaptive.usesHistoricalWeights,
    categoryRows,
    counts,
  };
}

export function getCategoryAnalytics(
  expenses: Expense[],
  categories: Category[],
  key: string,
  mode: 'month' | 'year'
): CategoryAnalyticsRow[] {
  const filtered = expenses.filter((e) =>
    mode === 'month' ? e.monthKey === key : e.monthKey.startsWith(`${key}-`)
  );

  const catMap = new Map<string, Category>();
  for (const c of categories) catMap.set(c.id, c);

  const agg = new Map<string, { total: number; count: number }>();
  let grandTotal = 0;

  for (const e of filtered) {
    grandTotal += e.amount;
    const prev = agg.get(e.categoryId) ?? { total: 0, count: 0 };
    agg.set(e.categoryId, { total: prev.total + e.amount, count: prev.count + 1 });
  }

  return Array.from(agg.entries())
    .map(([categoryId, stats]) => {
      const cat = catMap.get(categoryId);
      return {
        categoryId,
        name: cat?.name ?? 'Others',
        color: cat?.color ?? '#64748B',
        icon: cat?.icon ?? 'Package',
        total: stats.total,
        percentage: grandTotal > 0 ? (stats.total / grandTotal) * 100 : 0,
        count: stats.count,
        meanPerTx: stats.count > 0 ? stats.total / stats.count : 0,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export function getMonthlyTrendForYear(
  incomes: Income[],
  expenses: Expense[],
  year: number
): MonthlyTrendPoint[] {
  return Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    const monthKey = `${year}-${String(m).padStart(2, '0')}`;
    const cf = getCashflowSummary(incomes, expenses, monthKey);
    return {
      monthKey,
      label: getShortMonthName(m),
      income: cf.totalIncome,
      fixedIncome: cf.fixedIncome,
      additionalIncome: cf.additionalIncome,
      expenses: cf.totalExpenses,
      surplus: cf.netCashflow,
      savingsRate: cf.savingsRate,
    };
  });
}

export function getAnnualSummary(
  incomes: Income[],
  expenses: Expense[],
  year: number
): AnnualSummary {
  const trend = getMonthlyTrendForYear(incomes, expenses, year);
  const activeMonths = trend.filter((t) => t.income > 0 || t.expenses > 0);
  const totalFixedIncome = trend.reduce((s, t) => s + t.fixedIncome, 0);
  const totalAdditionalIncome = trend.reduce((s, t) => s + t.additionalIncome, 0);
  const totalIncome = totalFixedIncome + totalAdditionalIncome;
  const totalExpenses = trend.reduce((s, t) => s + t.expenses, 0);
  const totalAccumulatedSavings = totalIncome - totalExpenses;
  const activeMonthCount = activeMonths.length;
  const avgMonthlySavings = activeMonthCount > 0 ? totalAccumulatedSavings / activeMonthCount : 0;
  const avgAnnualSavingsRate = totalIncome > 0 ? (totalAccumulatedSavings / totalIncome) * 100 : 0;

  return {
    year,
    totalIncome,
    totalFixedIncome,
    totalAdditionalIncome,
    totalExpenses,
    totalAccumulatedSavings,
    avgMonthlySavings,
    avgAnnualSavingsRate,
    activeMonthCount,
  };
}

export function getNetWorthSummary(
  accounts: WealthAccount[],
  snapshots: WealthSnapshot[]
): NetWorthSummary {
  const grouped: NetWorthSummary['grouped'] = {
    cash: [],
    ewallet: [],
    emergency: [],
    investment: [],
    liability: [],
  };

  let totalCash = 0;
  let totalEwallet = 0;
  let totalEmergency = 0;
  let totalInvestment = 0;
  let totalLiabilities = 0;

  for (const acc of accounts) {
    grouped[acc.group].push(acc);
    switch (acc.group) {
      case 'cash':
        totalCash += acc.balance;
        break;
      case 'ewallet':
        totalEwallet += acc.balance;
        break;
      case 'emergency':
        totalEmergency += acc.balance;
        break;
      case 'investment':
        totalInvestment += acc.balance;
        break;
      case 'liability':
        totalLiabilities += acc.balance;
        break;
    }
  }

  const totalLiquid = totalCash + totalEwallet + totalEmergency;
  const totalAssets = totalLiquid + totalInvestment;
  const netWorth = totalAssets - totalLiabilities;

  const sortedSnapshots = [...snapshots].sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  let momDelta = 0;
  let momDeltaPct = 0;
  if (sortedSnapshots.length >= 2) {
    const prev = sortedSnapshots[sortedSnapshots.length - 2];
    momDelta = netWorth - prev.netWorth;
    momDeltaPct = prev.netWorth !== 0 ? (momDelta / Math.abs(prev.netWorth)) * 100 : 0;
  }

  return {
    totalLiquid,
    totalCash,
    totalEwallet,
    totalEmergency,
    totalInvestment,
    totalAssets,
    totalLiabilities,
    netWorth,
    liquidPct: totalAssets > 0 ? (totalLiquid / totalAssets) * 100 : 0,
    investmentPct: totalAssets > 0 ? (totalInvestment / totalAssets) * 100 : 0,
    momDelta,
    momDeltaPct,
    grouped,
  };
}

export function getAvailableYears(incomes: Income[], expenses: Expense[], activeMonthKey: string): number[] {
  const years = new Set<number>([Number(activeMonthKey.slice(0, 4))]);
  for (const i of incomes) years.add(Number(i.monthKey.slice(0, 4)));
  for (const e of expenses) years.add(Number(e.monthKey.slice(0, 4)));
  return Array.from(years)
    .filter((y) => Number.isFinite(y) && y > 2000)
    .sort((a, b) => b - a);
}
