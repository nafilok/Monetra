import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  PiggyBank,
  ReceiptText,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import {
  getBudgetSummary,
  getCashflowSummary,
  getMonthlyExpenseSummary,
  getMonthlyIncomeSummary,
  getNetWorthSummary,
  getSurplusAllocation,
} from '../utils/calculations';
import { formatIDR, formatPercent } from '../utils/format';
import { CategoryIcon } from '../components/common/CategoryIcon';
import { DayJournalInspector } from '../components/transactions/DayJournalInspector';
import { IncomeHeroCard } from '../components/transactions/IncomeHeroCard';

export const DashboardView: React.FC = () => {
  const {
    state,
    activeMonthKey,
    selectedDay,
    setSelectedDay,
    setActiveTab,
    theme,
  } = useFinance();

  const [ledgerExpandedMobile, setLedgerExpandedMobile] = useState(true);

  const incomeSummary = useMemo(
    () => getMonthlyIncomeSummary(state.incomes, activeMonthKey),
    [state.incomes, activeMonthKey]
  );
  const expenseSummary = useMemo(
    () => getMonthlyExpenseSummary(state.expenses, activeMonthKey),
    [state.expenses, activeMonthKey]
  );
  const cashflow = useMemo(
    () => getCashflowSummary(state.incomes, state.expenses, activeMonthKey),
    [state.incomes, state.expenses, activeMonthKey]
  );
  const allocation = useMemo(
    () => getSurplusAllocation(cashflow, state.allocationRule),
    [cashflow, state.allocationRule]
  );
  const budgetSummary = useMemo(
    () =>
      getBudgetSummary(
        state.expenses,
        state.categories,
        state.allocationRule,
        incomeSummary,
        activeMonthKey
      ),
    [state.expenses, state.categories, state.allocationRule, incomeSummary, activeMonthKey]
  );
  const wealthSummary = useMemo(
    () => getNetWorthSummary(state.wealthAccounts, state.wealthSnapshots),
    [state.wealthAccounts, state.wealthSnapshots]
  );

  // Pick a valid active day for the journal inspector
  const activeDay = useMemo(() => {
    if (selectedDay && selectedDay >= 1 && selectedDay <= expenseSummary.daysInMonth) {
      return selectedDay;
    }
    const latestWithSpend = [...expenseSummary.dailyTotals]
      .reverse()
      .find((d) => d.total > 0)?.day;
    return latestWithSpend ?? 1;
  }, [selectedDay, expenseSummary]);

  const activeDayEntries = expenseSummary.dailyMap[activeDay] ?? [];
  const activeDayTotal = activeDayEntries.reduce((s, e) => s + e.amount, 0);

  // Show top spending days in compact ledger table (days with spending + active day)
  const ledgerDays = useMemo(() => {
    return expenseSummary.dailyTotals
      .filter((d) => d.total > 0 || d.day === activeDay)
      .slice(-12)
      .reverse();
  }, [expenseSummary.dailyTotals, activeDay]);

  const catMap = useMemo(
    () => new Map(state.categories.map((c) => [c.id, c])),
    [state.categories]
  );

  // Watchlist: categories with budget >= 70% or top 4 spent
  const watchlistRows = useMemo(() => {
    const flagged = budgetSummary.categoryRows.filter((r) => r.budget > 0 && r.percent >= 70);
    if (flagged.length >= 3) return flagged.slice(0, 4);
    return budgetSummary.categoryRows.filter((r) => r.budget > 0).slice(0, 4);
  }, [budgetSummary.categoryRows]);

  const barAxisColor = theme === 'dark' ? '#9d8e87' : '#766862';
  const barDefaultColor = theme === 'dark' ? '#eabda9' : '#9b4500';
  const barHighlightColor = theme === 'dark' ? '#34d399' : '#166534';
  const barHighSpendColor = theme === 'dark' ? '#f87171' : '#ba1a1a';

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* 1. PROMINENT INCOME HERO COMMAND CARD */}
      <IncomeHeroCard incomeSummary={incomeSummary} cashflow={cashflow} />

      {/* 2. BENTO KPI STRIP (4 cards) */}
      <section aria-label="Key Financial Metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Expenses Card */}
        <article className="min-w-0 rounded-2xl border border-line bg-card p-4 sm:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-ink-muted truncate">
              <span className="sm:hidden">Expenses</span>
              <span className="hidden sm:inline">Total Expenses</span>
            </span>
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-expense-soft text-expense">
              <ReceiptText className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-base sm:text-xl font-bold text-expense tabular-nums truncate">
              {formatIDR(expenseSummary.total)}
            </p>
            <p className="mt-1 text-[10px] sm:text-[11px] text-ink-secondary tabular-nums truncate">
              {formatIDR(expenseSummary.dailyMean, { compact: true })}/d ·{' '}
              <span className="text-income font-semibold">
                {expenseSummary.noSpendDaysCount} free
              </span>
            </p>
          </div>
        </article>

        {/* Daily Safe-to-Spend Card */}
        <article
          onClick={() => setActiveTab('budget')}
          className="cursor-pointer min-w-0 rounded-2xl border border-line bg-card p-4 sm:p-5 flex flex-col justify-between gap-2 hover:border-line-strong transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-ink-muted truncate">
              {budgetSummary.isClosedMonth ? 'Budget Used' : 'Safe / Day'}
            </span>
            <span
              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                budgetSummary.status === 'overbudget'
                  ? 'bg-expense-soft text-expense'
                  : budgetSummary.status === 'warning'
                  ? 'bg-warning-soft text-warning'
                  : 'bg-income-soft text-income'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-base sm:text-xl font-bold text-ink tabular-nums truncate">
              {budgetSummary.isClosedMonth
                ? formatPercent(budgetSummary.percentUsed, 0)
                : formatIDR(budgetSummary.dailySafeToSpend)}
            </p>
            <p className="mt-1 text-[11px] text-ink-secondary tabular-nums truncate">
              {budgetSummary.isClosedMonth
                ? `${formatIDR(budgetSummary.remainingBudget, { showSign: true, compact: true })} left`
                : `per day · ${budgetSummary.remainingDays}d left`}
            </p>
          </div>
        </article>

        {/* Smart Surplus Allocation Preview */}
        <article
          onClick={() => setActiveTab('budget')}
          className="cursor-pointer min-w-0 rounded-2xl border border-line bg-card p-4 sm:p-5 flex flex-col justify-between gap-2 hover:border-line-strong transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-ink-muted truncate">
              <span className="sm:hidden">Invest</span>
              <span className="hidden sm:inline">Invest Allocation</span>
            </span>
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-wealth-soft text-wealth">
              <PiggyBank className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-base sm:text-xl font-bold text-wealth tabular-nums truncate">
              {formatIDR(allocation.investAmount)}
            </p>
            <p className="mt-1 text-[11px] text-ink-secondary tabular-nums truncate">
              Savings: {formatIDR(allocation.savingsAmount, { compact: true })}
            </p>
          </div>
        </article>

        {/* Net Worth Card */}
        <article
          onClick={() => setActiveTab('wealth')}
          className="cursor-pointer min-w-0 rounded-2xl border border-line bg-card p-4 sm:p-5 flex flex-col justify-between gap-2 hover:border-line-strong transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-ink-muted truncate">
              <span className="sm:hidden">Net Worth</span>
              <span className="hidden sm:inline">Total Net Worth</span>
            </span>
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-wealth-soft text-wealth">
              <Wallet className="h-3.5 w-3.5" />
            </span>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-base sm:text-xl font-bold text-ink tabular-nums truncate">
              {formatIDR(wealthSummary.netWorth)}
            </p>
            <p
              className={`mt-1 font-mono text-[11px] font-semibold tabular-nums truncate ${
                wealthSummary.momDelta >= 0 ? 'text-income' : 'text-expense'
              }`}
            >
              {formatIDR(wealthSummary.momDelta, { showSign: true, compact: true })} MoM (
              {wealthSummary.momDelta >= 0 ? '+' : ''}
              {formatPercent(wealthSummary.momDeltaPct, 1)})
            </p>
          </div>
        </article>
      </section>

      {/* 3. ASYMMETRIC BENTO GRID: Left 8 (Chart + Daily Ledger) / Right 4 (Day Inspector + Budget Watchlist) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Left 8 Cols */}
        <div className="lg:col-span-8 min-w-0 space-y-5">
          {/* Compact Daily Spending Pulse Chart */}
          <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="font-headline text-base sm:text-lg font-bold text-ink">
                  Daily Spending Pulse
                </h2>
                <p className="text-xs text-ink-muted">
                  Click any bar to inspect that day&apos;s notes on the side
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('analytics')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-ochre hover:underline shrink-0"
              >
                Full Analytics
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="h-[210px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={expenseSummary.dailyTotals}
                  margin={{ top: 6, right: 6, left: -12, bottom: 0 }}
                  onClick={(stateData) => {
                    const dayNum = stateData?.activePayload?.[0]?.payload?.day;
                    if (typeof dayNum === 'number') setSelectedDay(dayNum);
                  }}
                >
                  <XAxis
                    dataKey="day"
                    tick={{ fill: barAxisColor, fontSize: 10, fontFamily: 'Space Mono' }}
                    axisLine={false}
                    tickLine={false}
                    interval={2}
                  />
                  <YAxis
                    tickFormatter={(v) => (v === 0 ? '0' : `${Math.round(v / 1000)}k`)}
                    tick={{ fill: barAxisColor, fontSize: 10, fontFamily: 'Space Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(67,39,26,0.05)' }}
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#1f1b19' : '#ffffff',
                      borderColor: theme === 'dark' ? '#564943' : '#e2d5cf',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontFamily: 'Space Mono',
                    }}
                    formatter={(value: number) => [formatIDR(value), 'Spent']}
                    labelFormatter={(day) => `Day ${String(day).padStart(2, '0')}`}
                  />
                  <Bar dataKey="total" radius={[5, 5, 0, 0]} cursor="pointer">
                    {expenseSummary.dailyTotals.map((entry) => (
                      <Cell
                        key={`cell-${entry.day}`}
                        fill={
                          entry.day === activeDay
                            ? barHighlightColor
                            : entry.tier === 4
                            ? barHighSpendColor
                            : barDefaultColor
                        }
                        fillOpacity={entry.day === activeDay ? 1 : 0.8}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Daily Journaled Ledger Table (CatatanKas-inspired) */}
          <section className="rounded-2xl border border-line bg-card overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-4 sm:px-5 py-4 border-b border-line">
              <div className="min-w-0">
                <h2 className="font-headline text-base sm:text-lg font-bold text-ink">
                  Daily Journal Ledger
                </h2>
                <p className="text-xs text-ink-muted truncate">
                  {expenseSummary.count} expense entries across {expenseSummary.activeDaysCount} active days
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('transactions')}
                  className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-line bg-subtle px-3 py-1.5 text-xs font-semibold text-ink hover:bg-hover"
                >
                  View All
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setLedgerExpandedMobile((v) => !v)}
                  className="sm:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-secondary"
                  aria-label="Toggle daily ledger"
                >
                  {ledgerExpandedMobile ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className={`${ledgerExpandedMobile ? 'block' : 'hidden sm:block'} overflow-x-auto`}>
              {ledgerDays.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-ink-muted">
                  No expenses logged for this month yet.
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead className="bg-subtle border-b border-line">
                    <tr>
                      <th className="px-4 sm:px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                        Day
                      </th>
                      <th className="px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                        Journal Notes &amp; Categories
                      </th>
                      <th className="px-4 sm:px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted text-right">
                        Per Hari
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {ledgerDays.map((dayRow) => {
                      const items = expenseSummary.dailyMap[dayRow.day] ?? [];
                      const isSelected = dayRow.day === activeDay;
                      return (
                        <tr
                          key={dayRow.date}
                          onClick={() => setSelectedDay(dayRow.day)}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-ochre-soft/45' : 'hover:bg-subtle'
                          }`}
                        >
                          <td className="px-4 sm:px-5 py-3 align-top whitespace-nowrap">
                            <span
                              className={`font-mono text-sm font-bold tabular-nums ${
                                isSelected ? 'text-ochre' : 'text-ink'
                              }`}
                            >
                              {String(dayRow.day).padStart(2, '0')}
                            </span>
                          </td>
                          <td className="px-3 py-3 align-top">
                            {items.length === 0 ? (
                              <span className="text-xs font-medium text-income">No-Spend Day</span>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {items.slice(0, 3).map((tx, idx) => {
                                  const cat = catMap.get(tx.categoryId);
                                  return (
                                    <span
                                      key={tx.id}
                                      className="inline-flex max-w-[230px] items-center gap-1 rounded-md border border-line bg-card px-2 py-0.5 text-[11px] text-ink"
                                    >
                                      <span className="font-mono text-[10px] font-bold text-ochre">
                                        [{idx + 1}]
                                      </span>
                                      <span className="truncate">
                                        {tx.note || cat?.name || 'Expense'}
                                      </span>
                                    </span>
                                  );
                                })}
                                {items.length > 3 && (
                                  <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                                    +{items.length - 3} more
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-4 sm:px-5 py-3 align-top text-right whitespace-nowrap">
                            <span
                              className={`font-mono text-xs sm:text-sm font-bold tabular-nums ${
                                isSelected ? 'text-ochre' : 'text-ink'
                              }`}
                            >
                              {formatIDR(dayRow.total)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        </div>

        {/* Right 4 Cols */}
        <div className="lg:col-span-4 min-w-0 space-y-5">
          <DayJournalInspector
            day={activeDay}
            entries={activeDayEntries}
            dayTotal={activeDayTotal}
          />

          {/* Budget Watchlist */}
          <section className="rounded-2xl border border-line bg-card p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-headline text-base font-bold text-ink">Budget Watchlist</h3>
              <button
                type="button"
                onClick={() => setActiveTab('budget')}
                className="text-xs font-semibold text-ochre hover:underline"
              >
                Manage
              </button>
            </div>

            <div className="space-y-3">
              {watchlistRows.map((row) => {
                const barColor =
                  row.status === 'overbudget'
                    ? 'bg-expense'
                    : row.status === 'warning'
                    ? 'bg-warning'
                    : 'bg-income';
                const badgeClass =
                  row.status === 'overbudget'
                    ? 'bg-expense-soft text-expense'
                    : row.status === 'warning'
                    ? 'bg-warning-soft text-warning'
                    : 'bg-income-soft text-income';

                return (
                  <div key={row.category.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-ink truncate">
                        <CategoryIcon
                          name={row.category.icon}
                          className="h-3.5 w-3.5 shrink-0"
                          color={row.category.color}
                        />
                        {row.category.name}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums ${badgeClass}`}>
                        {Math.round(row.percent)}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${Math.min(100, row.percent)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono text-[10px] text-ink-muted tabular-nums">
                      <span>{formatIDR(row.spent)}</span>
                      <span>of {formatIDR(row.budget)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
