import { describe, expect, it } from 'vitest';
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
} from './supabaseMappers';

const UID = 'user-123';

describe('Supabase row mappers', () => {
  it('round-trips settings and coerces bigint strings', () => {
    const row = toSettingsRow(
      UID,
      {
        investPercentFromFixedSavings: 70,
        savingsPercentFromFixedSavings: 30,
        additionalIncomeTarget: 'savings',
        monthlyBudgetCap: 4500000,
        monthlyBudgetCaps: { '2026-12': 3500000, '2027-01': 2800000 },
        monthlyCategoryBudgets: {
          '2027-01': { 'cat-daily-meal': 800000, 'cat-snacking': 200000 },
        },
        autoCarryFixedIncome: true,
      },
      ['2026-12']
    );
    const hydrated = fromSettingsRow({
      ...row,
      monthly_budget_cap: '4500000',
      monthly_budget_caps: { '2026-12': '3500000', '2027-01': 2800000 },
      monthly_category_budgets: {
        '2027-01': { 'cat-daily-meal': '800000', 'cat-snacking': 200000, 'cat-empty': 0 },
        invalid: { 'cat-daily-meal': 500000 },
      },
    });
    expect(hydrated.allocationRule.investPercentFromFixedSavings).toBe(70);
    expect(hydrated.allocationRule.savingsPercentFromFixedSavings).toBe(30);
    expect(hydrated.allocationRule.additionalIncomeTarget).toBe('savings');
    expect(hydrated.allocationRule.monthlyBudgetCap).toBe(4500000);
    expect(hydrated.allocationRule.monthlyBudgetCaps).toEqual({
      '2026-12': 3500000,
      '2027-01': 2800000,
    });
    expect(hydrated.allocationRule.monthlyCategoryBudgets).toEqual({
      '2027-01': { 'cat-daily-meal': 800000, 'cat-snacking': 200000 },
    });
    expect(hydrated.allocationRule.autoCarryFixedIncome).toBe(true);
    expect(hydrated.autoCarriedMonths).toEqual(['2026-12']);
  });

  it('round-trips category with optional monthly budget', () => {
    const row = toCategoryRow(
      UID,
      {
        id: 'cat-custom-1',
        name: 'Pets',
        icon: 'PawPrint',
        color: '#4F46E5',
        isCustom: true,
        isArchived: false,
      },
      10
    );
    expect(row.monthly_budget).toBeNull();
    const cat = fromCategoryRow(row);
    expect(cat.monthlyBudget).toBeUndefined();
    expect(cat.isCustom).toBe(true);
  });

  it('round-trips income and expense rows with bigint string coercion', () => {
    const incRow = toIncomeRow(UID, {
      id: 'inc-1',
      date: '2027-01-01',
      monthKey: '2027-01',
      amount: 6000000,
      type: 'fixed',
      source: 'Monthly Salary',
      isRecurring: true,
      createdAt: '2027-01-01T08:00:00Z',
    });
    const inc = fromIncomeRow({ ...incRow, amount: '6000000' });
    expect(inc.amount).toBe(6000000);
    expect(inc.note).toBeUndefined();
    expect(inc.isRecurring).toBe(true);

    const expRow = toExpenseRow(UID, {
      id: 'exp-1',
      date: '2027-01-02',
      time: '12:30',
      monthKey: '2027-01',
      amount: 35000,
      categoryId: 'cat-daily-meal',
      note: 'Moku Moku Nikudon',
      createdAt: '2027-01-02T12:30:00Z',
    });
    const exp = fromExpenseRow({ ...expRow, amount: '35000' });
    expect(exp.amount).toBe(35000);
    expect(exp.categoryId).toBe('cat-daily-meal');
    expect(exp.time).toBe('12:30');
    expect(exp.note).toBe('Moku Moku Nikudon');
  });

  it('round-trips wealth accounts, snapshots, logs, and realized records', () => {
    const accRow = toWealthAccountRow(UID, {
      id: 'acc-1',
      name: 'BCA Main',
      group: 'cash',
      balance: 8450000,
      institution: 'BCA',
      updatedAt: '2027-01-01T09:00:00Z',
    });
    expect(accRow.group_type).toBe('cash');
    const acc = fromWealthAccountRow({ ...accRow, balance: '8450000' });
    expect(acc.group).toBe('cash');
    expect(acc.balance).toBe(8450000);

    const snap = fromWealthSnapshotRow({
      ...toWealthSnapshotRow(UID, {
        monthKey: '2027-01',
        totalAssets: 50000000,
        totalLiabilities: 2000000,
        netWorth: 48000000,
      }),
      net_worth: '48000000',
    });
    expect(snap.netWorth).toBe(48000000);

    const log = fromWealthLogRow({
      ...toWealthLogRow(UID, {
        id: 'wlog-1',
        accountId: 'acc-1',
        accountName: 'BCA Main',
        previousBalance: 8000000,
        newBalance: 8450000,
        delta: 450000,
        reason: 'Monthly check-in',
        monthKey: '2027-01',
        createdAt: '2027-01-01T09:00:00Z',
      }),
      delta: '450000',
    });
    expect(log.delta).toBe(450000);

    const realized = fromRealizedMonthRow({
      ...toRealizedMonthRow(UID, {
        monthKey: '2026-12',
        investAmount: 3000000,
        savingsAmount: 1000000,
        investAccountId: 'acc-inv',
        savingsAccountId: 'acc-sav',
        realizedAt: '2027-01-01T09:00:00Z',
      }),
      invest_amount: '3000000',
    });
    expect(realized.investAmount).toBe(3000000);
    expect(realized.savingsAmount).toBe(1000000);
  });
});
