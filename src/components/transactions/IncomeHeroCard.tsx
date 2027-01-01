import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Repeat,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import type { CashflowSummary, MonthlyIncomeSummary } from '../../utils/calculations';
import { formatIDR, formatMonthLabel, formatPercent, formatShortDate } from '../../utils/format';

interface IncomeHeroCardProps {
  incomeSummary: MonthlyIncomeSummary;
  cashflow: CashflowSummary;
}

export const IncomeHeroCard: React.FC<IncomeHeroCardProps> = ({ incomeSummary, cashflow }) => {
  const {
    activeMonthKey,
    openQuickAdd,
    deleteIncome,
    pendingRecurringCarryTotal,
    carryRecurringIncome,
  } = useFinance();
  const [expanded, setExpanded] = useState(false);

  const isPositive = cashflow.netCashflow >= 0;

  return (
    <section
      aria-label="Monthly Income Overview"
      className="hero-income-gradient relative overflow-hidden rounded-2xl p-5 sm:p-6 lg:p-7 text-white shadow-hero dark:shadow-hero-dark"
    >
      {/* Subtle decorative radial highlights */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-emerald-300/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-16 -bottom-24 h-56 w-56 rounded-full bg-teal-300/10 blur-3xl"
      />

      <div className="relative z-10 flex flex-col gap-5">
        {/* Top Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-100 backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5 text-emerald-200" />
                Total Monthly Income · {formatMonthLabel(activeMonthKey)}
              </span>
              <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-50 tabular-nums">
                {incomeSummary.count} {incomeSummary.count === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            <p className="font-mono text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-white tabular-nums leading-tight break-words">
              {formatIDR(incomeSummary.total)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {pendingRecurringCarryTotal > 0 && (
              <button
                type="button"
                onClick={() => carryRecurringIncome(activeMonthKey)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-200/40 bg-emerald-500/25 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500/35 transition-colors backdrop-blur-sm"
              >
                <Repeat className="h-3.5 w-3.5" />
                <span>Carry Fixed ({formatIDR(pendingRecurringCarryTotal, { compact: true })})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => openQuickAdd({ mode: 'income' })}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-bold text-emerald-950 hover:bg-emerald-50 active:scale-[0.98] transition-all shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Add Income
            </button>
          </div>
        </div>

        {/* Fixed vs Additional Proportional Split + Key Cashflow Pills */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-4 border-t border-white/15 items-center">
          {/* Left 7 cols: Fixed vs Additional Breakdown */}
          <div className="lg:col-span-7 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-medium text-emerald-100/90">
              <span>Fixed vs Additional Split</span>
              <span className="font-mono tabular-nums">
                {formatPercent(incomeSummary.fixedPct, 0)} / {formatPercent(incomeSummary.additionalPct, 0)}
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15 flex">
              <div
                className="h-full bg-emerald-300 transition-all duration-300"
                style={{ width: `${Math.min(100, incomeSummary.fixedPct)}%` }}
              />
              <div
                className="h-full bg-amber-300 transition-all duration-300"
                style={{ width: `${Math.min(100, incomeSummary.additionalPct)}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-0.5">
              <div className="rounded-xl bg-white/10 px-3 py-2.5 backdrop-blur-sm">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-300 shrink-0" />
                  <span>Fixed Income</span>
                </div>
                <p className="mt-1 font-mono text-sm sm:text-base font-bold text-white tabular-nums truncate">
                  {formatIDR(incomeSummary.fixed)}
                </p>
              </div>

              <div className="rounded-xl bg-white/10 px-3 py-2.5 backdrop-blur-sm">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
                  <span className="h-2 w-2 rounded-full bg-amber-300 shrink-0" />
                  <span>Additional Income</span>
                </div>
                <p className="mt-1 font-mono text-sm sm:text-base font-bold text-white tabular-nums truncate">
                  {formatIDR(incomeSummary.additional)}
                </p>
              </div>
            </div>
          </div>

          {/* Right 5 cols: Net Cashflow & Savings Rate */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-black/20 border border-white/15 px-2.5 sm:px-3.5 py-3 backdrop-blur-sm min-w-0">
              <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-emerald-100/80 truncate">
                Net Cashflow
              </p>
              <p
                className={`mt-1 font-mono text-[13px] sm:text-lg font-bold tabular-nums leading-tight whitespace-nowrap ${
                  isPositive ? 'text-emerald-200' : 'text-rose-200'
                }`}
              >
                {formatIDR(cashflow.netCashflow, { showSign: true })}
              </p>
              <p className="mt-1 text-[10px] sm:text-[11px] text-emerald-100/70">
                {isPositive ? 'Monthly surplus' : 'Over income'}
              </p>
            </div>

            <div className="rounded-xl bg-black/20 border border-white/15 px-3.5 py-3 backdrop-blur-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-100/80">
                Savings Rate
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                {isPositive ? (
                  <TrendingUp className="h-4 w-4 text-emerald-200 shrink-0" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-rose-200 shrink-0" />
                )}
                <p
                  className={`font-mono text-base sm:text-lg font-bold tabular-nums ${
                    isPositive ? 'text-emerald-200' : 'text-rose-200'
                  }`}
                >
                  {formatPercent(cashflow.savingsRate, 1)}
                </p>
              </div>
              <p className="mt-1 text-[11px] text-emerald-100/70">of total income</p>
            </div>
          </div>
        </div>

        {/* Expandable Income Entries Drawer */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-100 hover:text-white transition-colors"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            <span>
              {expanded ? 'Hide' : 'View'} this month&apos;s income breakdown ({incomeSummary.count})
            </span>
          </button>

          {expanded && (
            <div className="mt-3 space-y-2">
              {incomeSummary.entries.length === 0 ? (
                <p className="rounded-xl bg-white/10 px-4 py-3 text-xs text-emerald-100">
                  No income logged for {formatMonthLabel(activeMonthKey)} yet. Click &ldquo;Add
                  Income&rdquo; to start.
                </p>
              ) : (
                incomeSummary.entries.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-white/10 border border-white/10 px-3.5 py-2.5 backdrop-blur-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            item.type === 'fixed'
                              ? 'bg-emerald-300/25 text-emerald-100'
                              : 'bg-amber-300/25 text-amber-100'
                          }`}
                        >
                          {item.type}
                        </span>
                        {item.isRecurring && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] text-white/90">
                            <Repeat className="h-2.5 w-2.5" /> auto
                          </span>
                        )}
                        <span className="text-sm font-semibold text-white truncate">
                          {item.source}
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-100/80 mt-0.5 truncate">
                        {formatShortDate(item.date)}
                        {item.note ? ` · ${item.note}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-sm font-bold text-white tabular-nums">
                        {formatIDR(item.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openQuickAdd({ mode: 'income', editingIncome: item })}
                        aria-label={`Edit income ${item.source}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteIncome(item.id)}
                        aria-label={`Delete income ${item.source}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-rose-100 hover:bg-rose-500/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
