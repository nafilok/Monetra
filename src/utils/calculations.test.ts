import { describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES } from '../data/defaultCategories';
import {
  getAnnualSummary,
  getBudgetStatus,
  getBudgetSummary,
  getCashflowSummary,
  getMonthlyExpenseSummary,
  getSurplusAllocation,
} from './calculations';
import { formatIDR, formatRupiahInput, getDaysInMonth, parseRupiahInput } from './format';
import { parseImportedCSV } from './importExport';
import type { AllocationRule, Expense, Income } from '../types/finance';

describe('format helpers', () => {
  it('formats IDR with dot separators and signs', () => {
    expect(formatIDR(15000)).toBe('Rp 15.000');
    expect(formatIDR(-157217)).toBe('-Rp 157.217');
    expect(formatIDR(250000, { showSign: true })).toBe('+Rp 250.000');
    expect(formatIDR(3200000, { compact: true })).toBe('Rp 3,2jt');
  });

  it('formats and parses rupiah input safely', () => {
    expect(formatRupiahInput('15000')).toBe('15.000');
    expect(formatRupiahInput('Rp 00250.500')).toBe('250.500');
    expect(parseRupiahInput('Rp 1.250.000')).toBe(1250000);
    expect(parseRupiahInput('')).toBe(0);
  });

  it('handles leap and non-leap February day counts', () => {
    expect(getDaysInMonth('2024-02')).toBe(29);
    expect(getDaysInMonth('2026-02')).toBe(28);
    expect(getDaysInMonth('2026-12')).toBe(31);
  });
});

describe('financial calculations', () => {
  const incomes: Income[] = [
    {
      id: 'i1',
      date: '2026-12-01',
      monthKey: '2026-12',
      amount: 6000000,
      type: 'fixed',
      source: 'Salary',
      createdAt: '2026-12-01T08:00:00Z',
    },
    {
      id: 'i2',
      date: '2026-12-15',
      monthKey: '2026-12',
      amount: 1000000,
      type: 'additional',
      source: 'Warteg',
      createdAt: '2026-12-15T08:00:00Z',
    },
  ];

  const expenses: Expense[] = [
    {
      id: 'e1',
      date: '2026-12-01',
      monthKey: '2026-12',
      amount: 1000000,
      categoryId: 'cat-daily-meal',
      note: 'Meal prep',
      createdAt: '2026-12-01T12:00:00Z',
    },
    {
      id: 'e2',
      date: '2026-12-05',
      monthKey: '2026-12',
      amount: 500000,
      categoryId: 'cat-snacking',
      note: 'Coffee & snacks',
      createdAt: '2026-12-05T15:00:00Z',
    },
  ];

  it('computes cashflow and savings rate accurately', () => {
    const cf = getCashflowSummary(incomes, expenses, '2026-12');
    expect(cf.totalIncome).toBe(7000000);
    expect(cf.fixedIncome).toBe(6000000);
    expect(cf.additionalIncome).toBe(1000000);
    expect(cf.totalExpenses).toBe(1500000);
    expect(cf.netCashflow).toBe(5500000);
    expect(cf.fixedNetSavings).toBe(4500000);
    expect(cf.savingsRate).toBeCloseTo((5500000 / 7000000) * 100, 2);
  });

  it('computes no-spend days and highest spend day with top category & note', () => {
    const richExpenses: Expense[] = [
      ...expenses,
      {
        id: 'e3',
        date: '2026-12-05',
        monthKey: '2026-12',
        amount: 600000,
        categoryId: 'cat-entertainment',
        note: 'Funworld',
        createdAt: '2026-12-05T18:00:00Z',
      },
      {
        id: 'e4',
        date: '2026-12-05',
        monthKey: '2026-12',
        amount: 150000,
        categoryId: 'cat-daily-meal',
        note: 'Dinner',
        createdAt: '2026-12-05T19:00:00Z',
      },
    ];
    const summary = getMonthlyExpenseSummary(richExpenses, '2026-12');
    expect(summary.daysInMonth).toBe(31);
    expect(summary.activeDaysCount).toBe(2);
    expect(summary.noSpendDaysCount).toBe(29);
    expect(summary.highestDay?.day).toBe(5);
    expect(summary.highestDay?.total).toBe(1250000);
    expect(summary.highestDay?.topCategoryId).toBe('cat-entertainment');
    expect(summary.highestDay?.topNote).toBe('Funworld');
  });

  it('allocates surplus using 75/25 split and 100% additional routing', () => {
    const cf = getCashflowSummary(incomes, expenses, '2026-12');
    const ruleInvest: AllocationRule = {
      investPercentFromFixedSavings: 75,
      savingsPercentFromFixedSavings: 25,
      additionalIncomeTarget: 'invest',
    };
    const res1 = getSurplusAllocation(cf, ruleInvest);
    // fixedNetSavings = 4,500,000 => 3,375,000 invest + 1,125,000 savings + 1,000,000 additional to invest
    expect(res1.investAmount).toBe(4375000);
    expect(res1.savingsAmount).toBe(1125000);

    const ruleSavings: AllocationRule = {
      ...ruleInvest,
      additionalIncomeTarget: 'savings',
    };
    const res2 = getSurplusAllocation(cf, ruleSavings);
    expect(res2.investAmount).toBe(3375000);
    expect(res2.savingsAmount).toBe(2125000);
  });

  it('handles deficit gracefully with zero realizable defaults', () => {
    const deficitCashflow = {
      totalIncome: 1000000,
      fixedIncome: 1000000,
      additionalIncome: 0,
      totalExpenses: 1500000,
      netCashflow: -500000,
      fixedNetSavings: -500000,
      savingsRate: -50,
    };
    const res = getSurplusAllocation(deficitCashflow, {
      investPercentFromFixedSavings: 75,
      savingsPercentFromFixedSavings: 25,
      additionalIncomeTarget: 'invest',
    });
    expect(res.isDeficit).toBe(true);
    expect(res.realizableInvest).toBe(0);
    expect(res.realizableSavings).toBe(0);
  });

  it('evaluates budget threshold colors and daily safe-to-spend', () => {
    expect(getBudgetStatus(79, 100)).toBe('safe');
    expect(getBudgetStatus(80, 100)).toBe('warning');
    expect(getBudgetStatus(99.9, 100)).toBe('warning');
    expect(getBudgetStatus(100, 100)).toBe('overbudget');
    expect(getBudgetStatus(50, 0)).toBe('unbudgeted');

    const summary = getBudgetSummary(
      expenses,
      DEFAULT_CATEGORIES,
      {
        investPercentFromFixedSavings: 75,
        savingsPercentFromFixedSavings: 25,
        additionalIncomeTarget: 'invest',
        monthlyBudgetCap: 4600000,
      },
      {
        total: 7000000,
        fixed: 6000000,
        additional: 1000000,
        fixedPct: 85.7,
        additionalPct: 14.3,
        count: 2,
        entries: incomes,
      },
      '2026-12',
      new Date(2026, 11, 22) // 10 days remaining (22..31 inclusive)
    );
    expect(summary.remainingDays).toBe(10);
    expect(summary.remainingBudget).toBe(3100000);
    expect(summary.dailySafeToSpend).toBe(310000);
    expect(summary.isCustomMonthCap).toBe(false);
  });

  it('supports per-month dynamic budget cap overrides with default fallback', () => {
    const rule: AllocationRule = {
      investPercentFromFixedSavings: 75,
      savingsPercentFromFixedSavings: 25,
      additionalIncomeTarget: 'invest',
      monthlyBudgetCap: 3000000,
      monthlyBudgetCaps: {
        '2026-12': 4200000,
      },
    };
    const incSummary = {
      total: 3000000,
      fixed: 3000000,
      additional: 0,
      fixedPct: 100,
      additionalPct: 0,
      count: 1,
      entries: [],
    };
    const decBudget = getBudgetSummary(expenses, DEFAULT_CATEGORIES, rule, incSummary, '2026-12');
    expect(decBudget.monthlyCap).toBe(4200000);
    expect(decBudget.isCustomMonthCap).toBe(true);
    expect(decBudget.defaultCap).toBe(3000000);

    const novBudget = getBudgetSummary(expenses, DEFAULT_CATEGORIES, rule, incSummary, '2026-11');
    expect(novBudget.monthlyCap).toBe(3000000);
    expect(novBudget.isCustomMonthCap).toBe(false);
  });

  it('adaptively allocates category budgets to fit overall monthly cap', () => {
    const rule: AllocationRule = {
      investPercentFromFixedSavings: 75,
      savingsPercentFromFixedSavings: 25,
      additionalIncomeTarget: 'invest',
      monthlyBudgetCaps: {
        '2027-01': 2000000,
      },
    };
    const incSummary = {
      total: 4000000,
      fixed: 4000000,
      additional: 0,
      fixedPct: 100,
      additionalPct: 0,
      count: 1,
      entries: [],
    };
    // No prior-month expenses -> default weights
    const summary = getBudgetSummary([], DEFAULT_CATEGORIES, rule, incSummary, '2027-01');
    expect(summary.usesHistoricalWeights).toBe(false);
    expect(summary.totalAllocatedCategoryBudgets).toBe(2000000);
    expect(summary.unallocatedBudget).toBe(0);
    expect(summary.customCategoryCount).toBe(0);
    for (const row of summary.categoryRows) {
      expect(row.budget % 5000).toBe(0);
      expect(row.isCustomBudget).toBe(false);
    }
    const dailyMeal = summary.categoryRows.find((r) => r.category.id === 'cat-daily-meal');
    const maxBudget = Math.max(...summary.categoryRows.map((r) => r.budget));
    expect(dailyMeal?.budget).toBe(maxBudget);
  });

  it('weights adaptive category budgets using prior-month historical spending', () => {
    const historicalExpenses: Expense[] = [
      {
        id: 'h1',
        date: '2026-12-05',
        monthKey: '2026-12',
        amount: 900000,
        categoryId: 'cat-transport',
        createdAt: '2026-12-05T10:00:00Z',
      },
      {
        id: 'h2',
        date: '2026-12-06',
        monthKey: '2026-12',
        amount: 100000,
        categoryId: 'cat-daily-meal',
        createdAt: '2026-12-06T10:00:00Z',
      },
    ];
    const rule: AllocationRule = {
      investPercentFromFixedSavings: 75,
      savingsPercentFromFixedSavings: 25,
      additionalIncomeTarget: 'invest',
      monthlyBudgetCaps: {
        '2027-01': 2000000,
      },
    };
    const incSummary = {
      total: 4000000,
      fixed: 4000000,
      additional: 0,
      fixedPct: 100,
      additionalPct: 0,
      count: 1,
      entries: [],
    };
    const withoutHist = getBudgetSummary([], DEFAULT_CATEGORIES, rule, incSummary, '2027-01');
    const withHist = getBudgetSummary(
      historicalExpenses,
      DEFAULT_CATEGORIES,
      rule,
      incSummary,
      '2027-01'
    );
    expect(withHist.usesHistoricalWeights).toBe(true);
    expect(withHist.totalAllocatedCategoryBudgets).toBeLessThanOrEqual(2000000);
    const transportBefore = withoutHist.categoryRows.find((r) => r.category.id === 'cat-transport')!.budget;
    const transportAfter = withHist.categoryRows.find((r) => r.category.id === 'cat-transport')!.budget;
    expect(transportAfter).toBeGreaterThan(transportBefore);
  });

  it('locks custom category override and rebalances remaining Auto categories', () => {
    const rule: AllocationRule = {
      investPercentFromFixedSavings: 75,
      savingsPercentFromFixedSavings: 25,
      additionalIncomeTarget: 'invest',
      monthlyBudgetCaps: {
        '2027-01': 2000000,
      },
      monthlyCategoryBudgets: {
        '2027-01': {
          'cat-daily-meal': 800000,
        },
      },
    };
    const incSummary = {
      total: 4000000,
      fixed: 4000000,
      additional: 0,
      fixedPct: 100,
      additionalPct: 0,
      count: 1,
      entries: [],
    };
    const summary = getBudgetSummary([], DEFAULT_CATEGORIES, rule, incSummary, '2027-01');
    const dailyMeal = summary.categoryRows.find((r) => r.category.id === 'cat-daily-meal')!;
    expect(dailyMeal.isCustomBudget).toBe(true);
    expect(dailyMeal.budget).toBe(800000);
    expect(summary.customCategoryCount).toBe(1);
    const autoSum = summary.categoryRows
      .filter((r) => !r.isCustomBudget)
      .reduce((s, r) => s + r.budget, 0);
    expect(autoSum).toBe(1200000);
    expect(summary.totalAllocatedCategoryBudgets).toBe(2000000);
    expect(summary.unallocatedBudget).toBe(0);
  });

  it('flags over-allocation and zeroes Auto categories when custom overrides exceed cap', () => {
    const rule: AllocationRule = {
      investPercentFromFixedSavings: 75,
      savingsPercentFromFixedSavings: 25,
      additionalIncomeTarget: 'invest',
      monthlyBudgetCaps: {
        '2027-01': 2000000,
      },
      monthlyCategoryBudgets: {
        '2027-01': {
          'cat-daily-meal': 1500000,
          'cat-snacking': 800000,
        },
      },
    };
    const incSummary = {
      total: 4000000,
      fixed: 4000000,
      additional: 0,
      fixedPct: 100,
      additionalPct: 0,
      count: 1,
      entries: [],
    };
    const summary = getBudgetSummary([], DEFAULT_CATEGORIES, rule, incSummary, '2027-01');
    expect(summary.totalAllocatedCategoryBudgets).toBe(2300000);
    expect(summary.unallocatedBudget).toBe(-300000);
    for (const row of summary.categoryRows.filter((r) => !r.isCustomBudget)) {
      expect(row.budget).toBe(0);
    }
  });

  it('calculates annual summary across active months', () => {
    const ann = getAnnualSummary(incomes, expenses, 2026);
    expect(ann.activeMonthCount).toBe(1);
    expect(ann.totalAccumulatedSavings).toBe(5500000);
    expect(ann.avgMonthlySavings).toBe(5500000);
  });
});

describe('CSV importer', () => {
  it('parses standard tabular CSV with incomes and expenses', () => {
    const csv = [
      'date,type,category_or_source,income_type,amount,note',
      '2026-12-01,income,Monthly Salary,fixed,6000000,Base salary',
      '2026-12-03,expense,Daily Meal,,35000,"Moku Moku, extra egg"',
    ].join('\n');

    const res = parseImportedCSV(csv, DEFAULT_CATEGORIES, '2026-12');
    expect(res.format).toBe('tabular');
    expect(res.incomesToAdd).toHaveLength(1);
    expect(res.expensesToAdd).toHaveLength(1);
    expect(res.expensesToAdd[0].amount).toBe(35000);
    expect(res.expensesToAdd[0].note).toBe('Moku Moku, extra egg');
  });

  it('parses Google Sheets matrix CSV with Indonesian category aliases', () => {
    const csv = [
      'Day,Daily Meals,Jajanan,Hiburan,Per Hari',
      '1,"15.000","8.000",,"23.000"',
      '2,20000,,50000,70000',
      'Total,35000,8000,50000,93000',
    ].join('\n');

    const res = parseImportedCSV(csv, DEFAULT_CATEGORIES, '2026-11');
    expect(res.format).toBe('matrix');
    expect(res.expensesToAdd).toHaveLength(4);
    expect(res.expensesToAdd.map((e) => e.categoryId)).toEqual([
      'cat-daily-meal',
      'cat-snacking',
      'cat-daily-meal',
      'cat-entertainment',
    ]);
  });
});
