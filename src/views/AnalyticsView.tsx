import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart2,
  CalendarCheck2,
  Flame,
  PieChart as PieChartIcon,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import {
  getAnnualSummary,
  getAvailableYears,
  getCategoryAnalytics,
  getMonthlyExpenseSummary,
  getMonthlyTrendForYear,
} from '../utils/calculations';
import {
  formatIDR,
  formatMonthLabel,
  formatPercent,
  formatShortDate,
} from '../utils/format';
import { CategoryIcon } from '../components/common/CategoryIcon';

export const AnalyticsView: React.FC = () => {
  const { state, activeMonthKey, setActiveMonthKey, theme } = useFinance();

  const [scope, setScope] = useState<'month' | 'year'>('month');
  const [dailyChartType, setDailyChartType] = useState<'bar' | 'area'>('bar');
  const [catChartType, setCatChartType] = useState<'donut' | 'bar'>('donut');

  const selectedYear = Number(activeMonthKey.slice(0, 4));
  const availableYears = useMemo(
    () => getAvailableYears(state.incomes, state.expenses, activeMonthKey),
    [state.incomes, state.expenses, activeMonthKey]
  );

  const expenseSummary = useMemo(
    () => getMonthlyExpenseSummary(state.expenses, activeMonthKey),
    [state.expenses, activeMonthKey]
  );

  const categoryRows = useMemo(
    () =>
      getCategoryAnalytics(
        state.expenses,
        state.categories,
        scope === 'month' ? activeMonthKey : String(selectedYear),
        scope
      ),
    [state.expenses, state.categories, scope, activeMonthKey, selectedYear]
  );

  const trendData = useMemo(
    () => getMonthlyTrendForYear(state.incomes, state.expenses, selectedYear),
    [state.incomes, state.expenses, selectedYear]
  );

  const activeTrendData = useMemo(() => {
    const withData = trendData.filter((t) => t.income > 0 || t.expenses > 0);
    return withData.length > 0 ? withData : trendData.slice(-4);
  }, [trendData]);

  const annualSummary = useMemo(
    () => getAnnualSummary(state.incomes, state.expenses, selectedYear),
    [state.incomes, state.expenses, selectedYear]
  );

  const axisColor = theme === 'dark' ? '#9d8e87' : '#766862';
  const gridColor = theme === 'dark' ? '#3d3430' : '#ece0da';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#1f1b19' : '#ffffff',
    borderColor: theme === 'dark' ? '#564943' : '#e2d5cf',
    borderRadius: '12px',
    fontSize: '12px',
    fontFamily: 'Space Mono',
  };

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Header Scope Switcher */}
      <section className="rounded-2xl border border-line bg-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-base sm:text-lg font-bold text-ink">
            {scope === 'month'
              ? `${formatMonthLabel(activeMonthKey)} Analytics`
              : `${selectedYear} Year-to-Date Analytics`}
          </h2>
          <p className="text-xs text-ink-muted">
            Switch between monthly breakdown and full-year cashflow trends
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-muted p-1">
            <button
              type="button"
              onClick={() => setScope('month')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                scope === 'month' ? 'bg-card text-ink shadow-sm' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setScope('year')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                scope === 'year' ? 'bg-card text-ink shadow-sm' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Annual / YTD
            </button>
          </div>

          <select
            value={selectedYear}
            onChange={(e) => {
              const yr = e.target.value;
              setActiveMonthKey(`${yr}-${activeMonthKey.slice(5, 7)}`);
            }}
            aria-label="Select year"
            className="rounded-xl border border-line bg-subtle px-3 py-2 font-mono text-xs font-bold text-ink focus:outline-none"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Annual KPI Row (when Year scope selected, also visible below for quick scan) */}
      {scope === 'year' && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <article className="rounded-2xl border border-income/30 bg-income-soft/45 p-5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-income">
              Total Savings ({selectedYear})
            </span>
            <p className="mt-1.5 font-mono text-2xl font-bold text-income tabular-nums">
              {formatIDR(annualSummary.totalAccumulatedSavings, { showSign: true })}
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              Income {formatIDR(annualSummary.totalIncome, { compact: true })} − Exp{' '}
              {formatIDR(annualSummary.totalExpenses, { compact: true })}
            </p>
          </article>

          <article className="rounded-2xl border border-line bg-card p-5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Avg Monthly Savings
            </span>
            <p className="mt-1.5 font-mono text-2xl font-bold text-ink tabular-nums">
              {formatIDR(annualSummary.avgMonthlySavings)}
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              Across {annualSummary.activeMonthCount} active months
            </p>
          </article>

          <article className="rounded-2xl border border-line bg-card p-5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Avg Annual Savings Rate
            </span>
            <p className="mt-1.5 font-mono text-2xl font-bold text-wealth tabular-nums">
              {formatPercent(annualSummary.avgAnnualSavingsRate, 1)}
            </p>
            <p className="mt-1 text-xs text-ink-secondary">Net surplus ÷ total income</p>
          </article>
        </section>
      )}

      {/* Daily Analytics Section (Monthly view) */}
      {scope === 'month' && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <article className="rounded-2xl border border-line bg-card p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  Daily Mean Spend
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums truncate">
                  {formatIDR(expenseSummary.dailyMean)}
                </p>
                <p className="text-[11px] text-ink-muted">across {expenseSummary.daysInMonth} days</p>
              </div>
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ochre-soft text-ochre">
                <Activity className="h-5 w-5" />
              </span>
            </article>

            <article className="rounded-2xl border border-line bg-card p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  Highest Spend Day
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-expense tabular-nums truncate">
                  {expenseSummary.highestDay ? formatIDR(expenseSummary.highestDay.total) : 'Rp 0'}
                </p>
                <p className="text-[11px] text-ink-muted truncate">
                  {expenseSummary.highestDay
                    ? `${formatShortDate(expenseSummary.highestDay.date)}${
                        expenseSummary.highestDay.topNote
                          ? ` · ${expenseSummary.highestDay.topNote}`
                          : ''
                      }`
                    : 'No spending yet'}
                </p>
              </div>
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-expense-soft text-expense">
                <Flame className="h-5 w-5" />
              </span>
            </article>

            <article className="rounded-2xl border border-line bg-card p-4 sm:p-5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  No-Spend Days
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-income tabular-nums">
                  {expenseSummary.noSpendDaysCount} days
                </p>
                <p className="text-[11px] text-ink-muted">
                  {formatPercent(
                    (expenseSummary.noSpendDaysCount / Math.max(1, expenseSummary.daysInMonth)) *
                      100,
                    0
                  )}{' '}
                  of {formatMonthLabel(activeMonthKey, true)}
                </p>
              </div>
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-income-soft text-income">
                <CalendarCheck2 className="h-5 w-5" />
              </span>
            </article>
          </div>

          <div className="rounded-2xl border border-line bg-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-headline text-base font-bold text-ink">
                  Daily Spending (Days 1–{expenseSummary.daysInMonth})
                </h3>
                <p className="text-xs text-ink-muted">Hover or tap bars to inspect exact Rupiah amounts</p>
              </div>
              <div className="inline-flex rounded-lg bg-muted p-0.5">
                <button
                  type="button"
                  onClick={() => setDailyChartType('bar')}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                    dailyChartType === 'bar' ? 'bg-card text-ink shadow-sm' : 'text-ink-muted'
                  }`}
                >
                  Bar
                </button>
                <button
                  type="button"
                  onClick={() => setDailyChartType('area')}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                    dailyChartType === 'area' ? 'bg-card text-ink shadow-sm' : 'text-ink-muted'
                  }`}
                >
                  Area
                </button>
              </div>
            </div>

            <div className="h-[250px] w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                {dailyChartType === 'bar' ? (
                  <BarChart
                    data={expenseSummary.dailyTotals}
                    margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fill: axisColor, fontSize: 10, fontFamily: 'Space Mono' }}
                      axisLine={false}
                      tickLine={false}
                      interval={1}
                    />
                    <YAxis
                      tickFormatter={(v) => (v === 0 ? '0' : `${Math.round(v / 1000)}k`)}
                      tick={{ fill: axisColor, fontSize: 10, fontFamily: 'Space Mono' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val: number) => [formatIDR(val), 'Spent']}
                      labelFormatter={(d) => `Day ${String(d).padStart(2, '0')}`}
                    />
                    <Bar
                      dataKey="total"
                      fill={theme === 'dark' ? '#ffb68e' : '#9b4500'}
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                ) : (
                  <AreaChart
                    data={expenseSummary.dailyTotals}
                    margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="dailyArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={theme === 'dark' ? '#ffb68e' : '#9b4500'} stopOpacity={0.35} />
                        <stop offset="95%" stopColor={theme === 'dark' ? '#ffb68e' : '#9b4500'} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="day"
                      tick={{ fill: axisColor, fontSize: 10, fontFamily: 'Space Mono' }}
                      axisLine={false}
                      tickLine={false}
                      interval={1}
                    />
                    <YAxis
                      tickFormatter={(v) => (v === 0 ? '0' : `${Math.round(v / 1000)}k`)}
                      tick={{ fill: axisColor, fontSize: 10, fontFamily: 'Space Mono' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val: number) => [formatIDR(val), 'Spent']}
                      labelFormatter={(d) => `Day ${String(d).padStart(2, '0')}`}
                    />
                    <Area
                      type="monotone"
                      dataKey="total"
                      stroke={theme === 'dark' ? '#ffb68e' : '#9b4500'}
                      strokeWidth={2.5}
                      fill="url(#dailyArea)"
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      )}

      {/* Category Distribution Chart + Summary Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 min-w-0 rounded-2xl border border-line bg-card p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="font-headline text-base font-bold text-ink">Category Distribution</h3>
            <div className="inline-flex rounded-lg bg-muted p-0.5">
              <button
                type="button"
                onClick={() => setCatChartType('donut')}
                aria-label="Donut chart"
                className={`inline-flex h-7 w-7 items-center justify-center rounded-md ${
                  catChartType === 'donut' ? 'bg-card text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                <PieChartIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCatChartType('bar')}
                aria-label="Horizontal bar chart"
                className={`inline-flex h-7 w-7 items-center justify-center rounded-md ${
                  catChartType === 'bar' ? 'bg-card text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                <BarChart2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {categoryRows.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-ink-muted py-12">
              No spending data for this period.
            </div>
          ) : (
            <>
              <div className="h-[240px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  {catChartType === 'donut' ? (
                    <PieChart>
                      <Pie
                        data={categoryRows}
                        dataKey="total"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={90}
                        paddingAngle={2}
                      >
                        {categoryRows.map((entry) => (
                          <Cell key={entry.categoryId} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(val: number) => [formatIDR(val), 'Total']}
                      />
                    </PieChart>
                  ) : (
                    <BarChart
                      data={categoryRows.slice(0, 7)}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                    >
                      <XAxis
                        type="number"
                        tickFormatter={(v) => formatIDR(v, { compact: true, symbol: false })}
                        tick={{ fill: axisColor, fontSize: 10, fontFamily: 'Space Mono' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={96}
                        tick={{ fill: axisColor, fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(val: number) => [formatIDR(val), 'Total']}
                      />
                      <Bar dataKey="total" radius={[0, 6, 6, 0]}>
                        {categoryRows.slice(0, 7).map((entry) => (
                          <Cell key={entry.categoryId} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>

              {/* Compact Top Categories Legend */}
              <div className="mt-3 pt-3 border-t border-line grid grid-cols-2 gap-x-3 gap-y-2">
                {categoryRows.slice(0, 6).map((row) => (
                  <div key={row.categoryId} className="flex items-center justify-between gap-2 text-xs min-w-0">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      <span className="truncate text-ink-secondary font-medium">{row.name}</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-ink tabular-nums shrink-0">
                      {formatPercent(row.percentage, 0)}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Detailed Category Table */}
        <div className="lg:col-span-7 min-w-0 rounded-2xl border border-line bg-card overflow-hidden flex flex-col">
          <header className="px-4 sm:px-5 py-4 border-b border-line">
            <h3 className="font-headline text-base font-bold text-ink">Category Summary Table</h3>
            <p className="text-xs text-ink-muted">
              Total spent, share %, transaction count &amp; mean spend per transaction
            </p>
          </header>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead className="bg-subtle border-b border-line">
                <tr>
                  <th className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    Category
                  </th>
                  <th className="px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted text-right">
                    Total
                  </th>
                  <th className="px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted text-right">
                    Share
                  </th>
                  <th className="px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted text-right">
                    Tx
                  </th>
                  <th className="px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-ink-muted text-right">
                    Mean / Tx
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {categoryRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-xs text-ink-muted">
                      No expenses recorded yet.
                    </td>
                  </tr>
                ) : (
                  categoryRows.map((row) => (
                    <tr key={row.categoryId} className="hover:bg-subtle/60">
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-ink">
                          <span
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                            style={{ backgroundColor: `${row.color}20` }}
                          >
                            <CategoryIcon name={row.icon} className="h-3.5 w-3.5" color={row.color} />
                          </span>
                          {row.name}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs font-bold text-ink tabular-nums whitespace-nowrap">
                        {formatIDR(row.total)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                        {formatPercent(row.percentage, 1)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-xs text-ink-secondary tabular-nums">
                        {row.count}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                        {formatIDR(row.meanPerTx)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Month-over-Month Trend Chart */}
      <section className="rounded-2xl border border-line bg-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-income" />
              <h3 className="font-headline text-base sm:text-lg font-bold text-ink">
                Income vs Expenses vs Surplus ({selectedYear})
              </h3>
            </div>
            <p className="text-xs text-ink-muted">
              Month-over-month comparison across active months
            </p>
          </div>
          {scope === 'month' && (
            <span className="font-mono text-xs font-bold text-income tabular-nums">
              YTD Savings: {formatIDR(annualSummary.totalAccumulatedSavings, { showSign: true })}
            </span>
          )}
        </div>

        <div className="h-[280px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={activeTrendData} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisColor, fontSize: 11, fontFamily: 'Space Mono' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatIDR(v, { compact: true, symbol: false })}
                tick={{ fill: axisColor, fontSize: 11, fontFamily: 'Space Mono' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(val: number, name: string) => [
                  formatIDR(val),
                  name === 'income' ? 'Income' : name === 'expenses' ? 'Expenses' : 'Net Surplus',
                ]}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <Bar
                dataKey="income"
                name="Income"
                fill={theme === 'dark' ? '#34d399' : '#166534'}
                radius={[5, 5, 0, 0]}
              />
              <Bar
                dataKey="expenses"
                name="Expenses"
                fill={theme === 'dark' ? '#f87171' : '#ba1a1a'}
                radius={[5, 5, 0, 0]}
              />
              <Line
                type="monotone"
                dataKey="surplus"
                name="Surplus"
                stroke={theme === 'dark' ? '#a5b4fc' : '#3730a3'}
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};
