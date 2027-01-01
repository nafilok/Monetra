import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  History,
  Info,
  Landmark,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  Smartphone,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import type { WealthAccount, WealthGroup } from '../types/finance';
import {
  getCashflowSummary,
  getNetWorthSummary,
  getSurplusAllocation,
} from '../utils/calculations';
import {
  formatIDR,
  formatMonthLabel,
  formatPercent,
  formatTimestamp,
} from '../utils/format';
import { getAccountCardStyle, getWealthAccountColor } from '../utils/institutionColors';
import { EmptyState } from '../components/common/EmptyState';
import { AccountModal } from '../components/wealth/AccountModal';
import { RealizeSurplusModal } from '../components/wealth/RealizeSurplusModal';
import { UpdateBalanceModal } from '../components/wealth/UpdateBalanceModal';

const GROUP_META: Record<
  WealthGroup,
  { title: string; subtitle: string; icon: typeof Landmark; tone: string }
> = {
  cash: {
    title: 'Cash & Bank Accounts',
    subtitle: 'Primary liquid balances',
    icon: Landmark,
    tone: 'text-income bg-income-soft',
  },
  ewallet: {
    title: 'E-Wallets',
    subtitle: 'Daily digital wallets',
    icon: Smartphone,
    tone: 'text-teal bg-subtle',
  },
  emergency: {
    title: 'Emergency Fund',
    subtitle: 'Low-risk liquid reserve',
    icon: Shield,
    tone: 'text-income bg-income-soft',
  },
  investment: {
    title: 'Investment Assets',
    subtitle: 'Mutual funds, stocks, bonds, gold, crypto',
    icon: TrendingUp,
    tone: 'text-wealth bg-wealth-soft',
  },
  liability: {
    title: 'Liabilities (Optional)',
    subtitle: 'Installments & debts reducing Net Worth',
    icon: CreditCard,
    tone: 'text-expense bg-expense-soft',
  },
};

export const WealthView: React.FC = () => {
  const { state, activeMonthKey, deleteWealthAccount, theme } = useFinance();

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<WealthAccount | null>(null);
  const [updatingAccount, setUpdatingAccount] = useState<WealthAccount | null>(null);
  const [realizeOpen, setRealizeOpen] = useState(false);
  const [showSplitTooltip, setShowSplitTooltip] = useState(false);

  const wealthSummary = useMemo(
    () => getNetWorthSummary(state.wealthAccounts, state.wealthSnapshots),
    [state.wealthAccounts, state.wealthSnapshots]
  );

  const cashflow = useMemo(
    () => getCashflowSummary(state.incomes, state.expenses, activeMonthKey),
    [state.incomes, state.expenses, activeMonthKey]
  );

  const allocation = useMemo(
    () => getSurplusAllocation(cashflow, state.allocationRule),
    [cashflow, state.allocationRule]
  );

  const alreadyRealized = useMemo(
    () => state.realizedMonths.find((r) => r.monthKey === activeMonthKey),
    [state.realizedMonths, activeMonthKey]
  );

  const chartData = useMemo(() => {
    return [...state.wealthSnapshots]
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
      .map((s) => ({
        ...s,
        label: formatMonthLabel(s.monthKey, true),
      }));
  }, [state.wealthSnapshots]);

  const axisColor = theme === 'dark' ? '#9d8e87' : '#766862';
  const gridColor = theme === 'dark' ? '#3d3430' : '#ece0da';

  const groupOrder: WealthGroup[] = ['cash', 'ewallet', 'emergency', 'investment', 'liability'];

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* 1. Net Worth Hero Banner */}
      <section className="wealth-banner-gradient relative rounded-2xl p-5 sm:p-6 lg:p-7 text-white shadow-lg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
        >
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-400/20 blur-3xl" />
        </div>

        <div className="relative z-10 flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-100">
                <Sparkles className="h-3.5 w-3.5" />
                Total Net Worth
              </span>
              <p className="mt-2 font-mono text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
                {formatIDR(wealthSummary.netWorth)}
              </p>
              <p
                className={`mt-1.5 font-mono text-xs sm:text-sm font-semibold tabular-nums ${
                  wealthSummary.momDelta >= 0 ? 'text-emerald-200' : 'text-rose-200'
                }`}
              >
                {formatIDR(wealthSummary.momDelta, { showSign: true })} MoM (
                {wealthSummary.momDelta >= 0 ? '+' : ''}
                {formatPercent(wealthSummary.momDeltaPct, 1)})
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingAccount(null);
                setAccountModalOpen(true);
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-bold text-indigo-950 hover:bg-indigo-50 shrink-0 self-start"
            >
              <Plus className="h-4 w-4" />
              Add Account
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-white/15">
            <div className="rounded-xl bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
              <p className="text-[11px] font-semibold text-indigo-100/80">Total Assets</p>
              <p className="font-mono text-base sm:text-lg font-bold text-white tabular-nums">
                {formatIDR(wealthSummary.totalAssets)}
              </p>
            </div>
            <div
              role="button"
              tabIndex={0}
              aria-label="Liquid vs Investment breakdown"
              aria-expanded={showSplitTooltip}
              onClick={() => setShowSplitTooltip((v) => !v)}
              onBlur={() => setShowSplitTooltip(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setShowSplitTooltip((v) => !v);
                } else if (e.key === 'Escape') {
                  setShowSplitTooltip(false);
                }
              }}
              className="group relative cursor-help rounded-xl bg-white/10 px-3.5 py-2.5 backdrop-blur-sm transition-colors hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/40"
            >
              <div className="flex items-center justify-between gap-1.5">
                <p className="text-[11px] font-semibold text-indigo-100/80">
                  Liquid vs Investment
                </p>
                <Info className="h-3.5 w-3.5 text-indigo-100/70 transition-colors group-hover:text-white" />
              </div>
              <p className="font-mono text-sm sm:text-base font-bold text-white tabular-nums">
                {formatPercent(wealthSummary.liquidPct, 0)} / {formatPercent(wealthSummary.investmentPct, 0)}
              </p>

              {/* Hover / Focus / Tap Breakdown Popover */}
              <div
                className={`pointer-events-none absolute bottom-full left-1/2 z-30 mb-2.5 w-64 sm:w-72 max-w-[calc(100vw-3rem)] -translate-x-1/2 rounded-xl border border-line bg-card p-3.5 text-ink shadow-xl transition-all duration-150 ${
                  showSplitTooltip
                    ? 'visible translate-y-0 opacity-100'
                    : 'invisible translate-y-1 opacity-0 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100'
                }`}
              >
                <div className="mb-2.5 flex h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-income transition-all"
                    style={{ width: `${Math.max(0, Math.min(100, wealthSummary.liquidPct))}%` }}
                  />
                  <div
                    className="h-full bg-wealth transition-all"
                    style={{ width: `${Math.max(0, Math.min(100, wealthSummary.investmentPct))}%` }}
                  />
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-ink-secondary">
                        <span className="h-2 w-2 rounded-full bg-income" />
                        Liquid ({formatPercent(wealthSummary.liquidPct, 1)})
                      </span>
                      <span className="font-mono font-bold text-ink tabular-nums">
                        {formatIDR(wealthSummary.totalLiquid)}
                      </span>
                    </div>
                    {(wealthSummary.totalCash > 0 ||
                      wealthSummary.totalEwallet > 0 ||
                      wealthSummary.totalEmergency > 0) && (
                      <div className="mt-1 space-y-0.5 pl-3.5 text-[11px] text-ink-muted">
                        {wealthSummary.totalCash > 0 && (
                          <div className="flex items-center justify-between">
                            <span>Cash / Bank</span>
                            <span className="font-mono tabular-nums">
                              {formatIDR(wealthSummary.totalCash)}
                            </span>
                          </div>
                        )}
                        {wealthSummary.totalEwallet > 0 && (
                          <div className="flex items-center justify-between">
                            <span>E-Wallets</span>
                            <span className="font-mono tabular-nums">
                              {formatIDR(wealthSummary.totalEwallet)}
                            </span>
                          </div>
                        )}
                        {wealthSummary.totalEmergency > 0 && (
                          <div className="flex items-center justify-between">
                            <span>Emergency Fund</span>
                            <span className="font-mono tabular-nums">
                              {formatIDR(wealthSummary.totalEmergency)}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink-secondary">
                      <span className="h-2 w-2 rounded-full bg-wealth" />
                      Investment ({formatPercent(wealthSummary.investmentPct, 1)})
                    </span>
                    <span className="font-mono font-bold text-ink tabular-nums">
                      {formatIDR(wealthSummary.totalInvestment)}
                    </span>
                  </div>
                </div>

                {/* Arrow caret */}
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 top-full -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rotate-45 border-b border-r border-line bg-card"
                />
              </div>
            </div>
            <div className="rounded-xl bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
              <p className="text-[11px] font-semibold text-rose-200/90">Total Liabilities</p>
              <p className="font-mono text-base sm:text-lg font-bold text-rose-200 tabular-nums">
                {formatIDR(wealthSummary.totalLiabilities)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 1-Click Realize Monthly Allocation Banner */}
      <section className="rounded-2xl border border-line bg-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-headline text-base font-bold text-ink">
              {formatMonthLabel(activeMonthKey)} Surplus Realization
            </h2>
            {alreadyRealized && (
              <span className="inline-flex items-center gap-1 rounded-full bg-income-soft px-2.5 py-0.5 text-[11px] font-bold text-income">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Realized
              </span>
            )}
          </div>
          {alreadyRealized ? (
            <p className="mt-1 text-xs text-ink-secondary">
              Recorded <strong className="font-mono">{formatIDR(alreadyRealized.investAmount)}</strong> to
              Investments and <strong className="font-mono">{formatIDR(alreadyRealized.savingsAmount)}</strong> to
              Savings.
            </p>
          ) : allocation.isDeficit ? (
            <p className="mt-1 text-xs text-ink-secondary">
              No positive surplus for {formatMonthLabel(activeMonthKey)} yet (net{' '}
              <span className="font-mono font-bold text-expense">
                {formatIDR(allocation.totalSurplus)}
              </span>
              ).
            </p>
          ) : (
            <p className="mt-1 text-xs text-ink-secondary">
              Ready to deposit{' '}
              <strong className="font-mono text-wealth">
                {formatIDR(allocation.realizableInvest)}
              </strong>{' '}
              (Invest) &amp;{' '}
              <strong className="font-mono text-income">
                {formatIDR(allocation.realizableSavings)}
              </strong>{' '}
              (Savings) into your accounts.
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={allocation.isDeficit || state.wealthAccounts.filter((a) => a.group !== 'liability').length === 0}
          onClick={() => setRealizeOpen(true)}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-income px-4 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-45 transition-opacity"
        >
          <CheckCircle2 className="h-4 w-4" />
          {alreadyRealized ? 'Realize Again / Adjust' : '1-Click Realize Allocation'}
        </button>
      </section>

      {/* 3. Net Worth Trend Chart */}
      {chartData.length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
          <div className="mb-3">
            <h2 className="font-headline text-base sm:text-lg font-bold text-ink">
              Net Worth Growth Trend
            </h2>
            <p className="text-xs text-ink-muted">Monthly snapshots of total assets vs net worth</p>
          </div>
          <div className="h-[250px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 12, right: 26, left: 4, bottom: 4 }}>
                <defs>
                  <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={theme === 'dark' ? '#a5b4fc' : '#3730a3'} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={theme === 'dark' ? '#a5b4fc' : '#3730a3'} stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="assetGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={theme === 'dark' ? '#34d399' : '#166534'} stopOpacity={0.2} />
                    <stop offset="95%" stopColor={theme === 'dark' ? '#34d399' : '#166534'} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="label"
                  padding={{ left: 12, right: 12 }}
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
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#1f1b19' : '#ffffff',
                    borderColor: theme === 'dark' ? '#564943' : '#e2d5cf',
                    borderRadius: '12px',
                    fontSize: '12px',
                    fontFamily: 'Space Mono',
                  }}
                  formatter={(value: number, name: string) => [
                    formatIDR(value),
                    name === 'netWorth'
                      ? 'Net Worth'
                      : name === 'totalAssets'
                      ? 'Total Assets'
                      : 'Liabilities',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="totalAssets"
                  stroke={theme === 'dark' ? '#34d399' : '#166534'}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fill="url(#assetGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="netWorth"
                  stroke={theme === 'dark' ? '#a5b4fc' : '#3730a3'}
                  strokeWidth={2.5}
                  fill="url(#nwGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* 4. Accounts by Group */}
      {state.wealthAccounts.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="No wealth accounts added yet"
          description="Add your bank account, e-wallets, emergency fund, or investment portfolio to start tracking Net Worth."
          actionLabel="Add First Account"
          onAction={() => {
            setEditingAccount(null);
            setAccountModalOpen(true);
          }}
        />
      ) : (
        <div className="space-y-4">
          {groupOrder.map((group) => {
            const items = wealthSummary.grouped[group];
            if (items.length === 0) return null;
            const meta = GROUP_META[group];
            const Icon = meta.icon;
            const groupTotal = items.reduce((s, a) => s + a.balance, 0);

            return (
              <section key={group} className="rounded-2xl border border-line bg-card p-4 sm:p-5">
                <header className="flex items-center justify-between gap-2 pb-3 border-b border-line">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-headline text-sm sm:text-base font-bold text-ink truncate">
                        {meta.title}
                      </h3>
                      <p className="text-[11px] text-ink-muted truncate">{meta.subtitle}</p>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-sm sm:text-base font-bold tabular-nums shrink-0 ${
                      group === 'liability' ? 'text-expense' : 'text-ink'
                    }`}
                  >
                    {group === 'liability' ? '-' : ''}
                    {formatIDR(groupTotal)}
                  </span>
                </header>

                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {items.map((acc) => {
                    const instTheme = getWealthAccountColor(acc.institution, acc.group);
                    const { cardStyle, badgeStyle, dotColor } = getAccountCardStyle(
                      instTheme,
                      theme
                    );

                    return (
                      <div
                        key={acc.id}
                        style={cardStyle}
                        className="rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-shadow hover:shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1">
                            <p className="text-sm font-bold text-ink truncate">{acc.name}</p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {acc.institution && (
                                <span
                                  style={badgeStyle}
                                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold leading-none"
                                >
                                  <span
                                    className="h-1.5 w-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: dotColor }}
                                  />
                                  <span className="truncate max-w-[140px]">{acc.institution}</span>
                                </span>
                              )}
                              <span className="text-[11px] text-ink-muted truncate">
                                Updated {formatTimestamp(acc.updatedAt)}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAccount(acc);
                                setAccountModalOpen(true);
                              }}
                              aria-label={`Edit ${acc.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-card/80 hover:text-ink"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteWealthAccount(acc.id)}
                              aria-label={`Delete ${acc.name}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-expense-soft hover:text-expense"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-mono text-lg font-bold tabular-nums ${
                              acc.group === 'liability' ? 'text-expense' : 'text-ink'
                            }`}
                          >
                            {formatIDR(acc.balance)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setUpdatingAccount(acc)}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-line bg-card/90 px-2.5 py-1 text-xs font-semibold text-ink hover:bg-card"
                          >
                            <RefreshCw className="h-3 w-3 text-wealth" />
                            Update Balance
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* 5. Balance Change History Log */}
      <section className="rounded-2xl border border-line bg-card p-4 sm:p-5">
        <header className="flex items-center gap-2 mb-3">
          <History className="h-4 w-4 text-ochre" />
          <h2 className="font-headline text-base font-bold text-ink">Balance Update History</h2>
        </header>

        {state.wealthLogs.length === 0 ? (
          <p className="text-xs text-ink-muted">No balance updates recorded yet.</p>
        ) : (
          <ul className="divide-y divide-line max-h-[300px] overflow-y-auto">
            {state.wealthLogs.slice(0, 20).map((log) => (
              <li
                key={log.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-ink truncate">{log.accountName}</p>
                  <p className="text-ink-muted truncate">
                    {log.reason} · {formatTimestamp(log.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 font-mono tabular-nums">
                  <span className="text-ink-muted">
                    {formatIDR(log.previousBalance, { compact: true })} →{' '}
                    {formatIDR(log.newBalance, { compact: true })}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      log.delta >= 0
                        ? 'bg-income-soft text-income'
                        : 'bg-expense-soft text-expense'
                    }`}
                  >
                    {formatIDR(log.delta, { showSign: true, compact: true })}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Modals */}
      <AccountModal
        open={accountModalOpen}
        onClose={() => {
          setAccountModalOpen(false);
          setEditingAccount(null);
        }}
        editingAccount={editingAccount}
      />
      <UpdateBalanceModal
        account={updatingAccount}
        onClose={() => setUpdatingAccount(null)}
      />
      <RealizeSurplusModal
        open={realizeOpen}
        onClose={() => setRealizeOpen(false)}
        allocation={allocation}
      />
    </div>
  );
};
