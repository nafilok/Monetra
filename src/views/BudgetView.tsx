import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Pencil,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  getBudgetSummary,
  getCashflowSummary,
  getMonthlyIncomeSummary,
  getSurplusAllocation,
} from '../utils/calculations';
import { formatIDR, formatMonthLabel, formatPercent, formatRupiahInput, parseRupiahInput } from '../utils/format';
import { AllocationRulePanel } from '../components/budget/AllocationRulePanel';
import { CategoryIcon } from '../components/common/CategoryIcon';

export const BudgetView: React.FC = () => {
  const {
    state,
    activeMonthKey,
    setMonthlyBudgetForMonth,
    setCategoryBudgetForMonth,
    resetMonthCategoryBudgets,
    setCategoryManagerOpen,
    setActiveTab,
  } = useFinance();

  const [editingCap, setEditingCap] = useState(false);
  const [capRaw, setCapRaw] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catBudgetRaw, setCatBudgetRaw] = useState('');

  const incomeSummary = useMemo(
    () => getMonthlyIncomeSummary(state.incomes, activeMonthKey),
    [state.incomes, activeMonthKey]
  );
  const cashflow = useMemo(
    () => getCashflowSummary(state.incomes, state.expenses, activeMonthKey),
    [state.incomes, state.expenses, activeMonthKey]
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
  const allocation = useMemo(
    () => getSurplusAllocation(cashflow, state.allocationRule),
    [cashflow, state.allocationRule]
  );

  const saveCap = () => {
    const val = parseRupiahInput(capRaw);
    setMonthlyBudgetForMonth(activeMonthKey, val > 0 ? val : undefined);
    setEditingCap(false);
  };

  const resetCapToDefault = () => {
    setMonthlyBudgetForMonth(activeMonthKey, undefined);
    setEditingCap(false);
  };

  const saveCatBudget = (catId: string) => {
    const val = parseRupiahInput(catBudgetRaw);
    setCategoryBudgetForMonth(activeMonthKey, catId, val > 0 ? val : undefined);
    setEditingCatId(null);
  };

  const resetCatBudgetToAuto = (catId: string) => {
    setCategoryBudgetForMonth(activeMonthKey, catId, undefined);
    setEditingCatId(null);
  };

  const overallBarColor =
    budgetSummary.status === 'overbudget'
      ? 'bg-expense'
      : budgetSummary.status === 'warning'
      ? 'bg-warning'
      : 'bg-income';

  const allocatedPct =
    budgetSummary.monthlyCap > 0
      ? (budgetSummary.totalAllocatedCategoryBudgets / budgetSummary.monthlyCap) * 100
      : 0;
  const isOverAllocated = budgetSummary.unallocatedBudget < 0;
  const isBalanced = budgetSummary.monthlyCap > 0 && budgetSummary.unallocatedBudget === 0;
  const allocationBarColor = isOverAllocated ? 'bg-expense' : 'bg-income';

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Top 3 Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Overall Monthly Budget */}
        <article className="rounded-2xl border border-line bg-card p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  Overall Budget · {formatMonthLabel(activeMonthKey, true)}
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    budgetSummary.isCustomMonthCap
                      ? 'bg-ochre-soft text-ochre'
                      : 'bg-muted text-ink-muted'
                  }`}
                >
                  {budgetSummary.isCustomMonthCap ? 'Custom' : 'Default'}
                </span>
              </div>
              {!editingCap ? (
                <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                  {formatIDR(budgetSummary.monthlyCap)}
                </p>
              ) : (
                <div className="mt-1.5 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      autoFocus
                      value={capRaw}
                      onChange={(e) => setCapRaw(formatRupiahInput(e.target.value))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveCap();
                        if (e.key === 'Escape') setEditingCap(false);
                      }}
                      className="w-36 rounded-lg border border-espresso bg-subtle px-2.5 py-1 font-mono text-sm font-bold text-ink focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={saveCap}
                      aria-label="Save cap"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-income text-white"
                    >
                      <Check className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCap(false)}
                      aria-label="Cancel"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-ink-secondary"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {budgetSummary.isCustomMonthCap && (
                    <button
                      type="button"
                      onClick={resetCapToDefault}
                      className="text-[11px] font-semibold text-ochre hover:underline"
                    >
                      Reset to default ({formatIDR(budgetSummary.defaultCap)})
                    </button>
                  )}
                </div>
              )}
            </div>
            {!editingCap && (
              <button
                type="button"
                onClick={() => {
                  setCapRaw(
                    budgetSummary.monthlyCap > 0
                      ? formatRupiahInput(String(budgetSummary.monthlyCap))
                      : ''
                  );
                  setEditingCap(true);
                }}
                aria-label="Edit monthly budget cap"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-subtle text-ink-secondary hover:bg-hover"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-all duration-300 ${overallBarColor}`}
              style={{ width: `${Math.min(100, budgetSummary.percentUsed)}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs tabular-nums">
            <span className="font-mono text-ink-secondary">
              Spent: <strong className="text-ink">{formatIDR(budgetSummary.totalSpent)}</strong>
            </span>
            <span
              className={`font-mono font-bold ${
                budgetSummary.remainingBudget < 0 ? 'text-expense' : 'text-income'
              }`}
            >
              {formatIDR(budgetSummary.remainingBudget, { showSign: true })}
            </span>
          </div>
        </article>

        {/* Daily Safe-to-Spend */}
        <article className="rounded-2xl border border-line bg-card p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Daily Safe-to-Spend
            </span>
            <ShieldCheck className="h-4 w-4 text-income" />
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-bold text-ink tabular-nums">
              {formatIDR(budgetSummary.dailySafeToSpend)}
            </p>
            <p className="mt-1 text-xs text-ink-secondary">
              {budgetSummary.isClosedMonth
                ? `${formatMonthLabel(activeMonthKey)} has closed — showing final remaining amount.`
                : `${formatIDR(Math.max(0, budgetSummary.remainingBudget))} ÷ ${budgetSummary.remainingDays} days remaining`}
            </p>
          </div>
        </article>

        {/* Budget Health Breakdown */}
        <article className="rounded-2xl border border-line bg-card p-5 flex flex-col justify-between gap-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Category Health
          </span>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-income-soft px-2.5 py-2 text-center">
              <CheckCircle2 className="h-4 w-4 text-income mx-auto mb-0.5" />
              <p className="font-mono text-lg font-bold text-income tabular-nums">
                {budgetSummary.counts.safe}
              </p>
              <p className="text-[10px] font-semibold text-income">&lt;80%</p>
            </div>
            <div className="rounded-xl bg-warning-soft px-2.5 py-2 text-center">
              <AlertTriangle className="h-4 w-4 text-warning mx-auto mb-0.5" />
              <p className="font-mono text-lg font-bold text-warning tabular-nums">
                {budgetSummary.counts.warning}
              </p>
              <p className="text-[10px] font-semibold text-warning">80–99%</p>
            </div>
            <div className="rounded-xl bg-expense-soft px-2.5 py-2 text-center">
              <AlertTriangle className="h-4 w-4 text-expense mx-auto mb-0.5" />
              <p className="font-mono text-lg font-bold text-expense tabular-nums">
                {budgetSummary.counts.overbudget}
              </p>
              <p className="text-[10px] font-semibold text-expense">≥100%</p>
            </div>
          </div>
        </article>
      </section>

      {/* Per-Category Budget Grid */}
      <section className="rounded-2xl border border-line bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-headline text-lg font-bold text-ink">Category Budgets</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-income-soft px-2 py-0.5 text-[10px] font-bold text-income">
                <Sparkles className="h-3 w-3" />
                Adaptive
              </span>
            </div>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {budgetSummary.monthlyCap > 0
                ? `Auto-balanced to fit ${formatIDR(budgetSummary.monthlyCap)} · ${
                    budgetSummary.usesHistoricalWeights
                      ? 'weighted by your past spending'
                      : 'default weights'
                  }. `
                : ''}
              Emerald (&lt;80%) · Amber (80–99%) · Coral (≥100%)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {budgetSummary.customCategoryCount > 0 && (
              <button
                type="button"
                onClick={() => resetMonthCategoryBudgets(activeMonthKey)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-ochre/30 bg-ochre-soft px-3 py-2 text-xs font-bold text-ochre hover:opacity-90"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset custom to Auto ({budgetSummary.customCategoryCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => setCategoryManagerOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line bg-subtle px-3.5 py-2 text-xs font-bold text-ink hover:bg-hover"
            >
              <Tag className="h-3.5 w-3.5 text-ochre" />
              Manage Categories
            </button>
          </div>
        </div>

        {/* Category Allocation Summary Strip */}
        <div
          className={`rounded-xl border px-3.5 py-2.5 space-y-2 ${
            isOverAllocated
              ? 'border-expense/30 bg-expense-soft/50'
              : 'border-line bg-subtle/60'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-mono text-ink-secondary tabular-nums">
              Allocated:{' '}
              <strong className={isOverAllocated ? 'text-expense' : 'text-ink'}>
                {formatIDR(budgetSummary.totalAllocatedCategoryBudgets)}
              </strong>{' '}
              / <span className="text-ink">{formatIDR(budgetSummary.monthlyCap)}</span>
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                isOverAllocated
                  ? 'bg-expense-soft text-expense'
                  : isBalanced
                  ? 'bg-income-soft text-income'
                  : 'bg-muted text-ink-secondary'
              }`}
            >
              {isOverAllocated
                ? `Over cap by ${formatIDR(Math.abs(budgetSummary.unallocatedBudget))}`
                : isBalanced
                ? '100% balanced'
                : `+${formatIDR(budgetSummary.unallocatedBudget)} buffer`}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={`h-full rounded-full transition-all duration-300 ${allocationBarColor}`}
              style={{ width: `${Math.min(100, Math.max(0, allocatedPct))}%` }}
            />
          </div>
          {isOverAllocated && (
            <p className="text-[11px] font-medium text-expense">
              Your custom category budgets exceed this month&apos;s overall budget. Lower a custom limit or raise the overall cap.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {budgetSummary.categoryRows.map((row) => {
            const isEditing = editingCatId === row.category.id;
            const barClass =
              row.status === 'overbudget'
                ? 'bg-expense'
                : row.status === 'warning'
                ? 'bg-warning'
                : row.status === 'safe'
                ? 'bg-income'
                : 'bg-line-strong';
            const badgeClass =
              row.status === 'overbudget'
                ? 'bg-expense-soft text-expense'
                : row.status === 'warning'
                ? 'bg-warning-soft text-warning'
                : row.status === 'safe'
                ? 'bg-income-soft text-income'
                : 'bg-muted text-ink-muted';
            const statusText =
              row.status === 'overbudget'
                ? 'Overbudget'
                : row.status === 'warning'
                ? 'Almost Out'
                : row.status === 'safe'
                ? 'Safe'
                : 'No Limit';

            return (
              <div
                key={row.category.id}
                className="rounded-xl border border-line bg-subtle/60 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${row.category.color}20` }}
                    >
                      <CategoryIcon
                        name={row.category.icon}
                        className="h-4 w-4"
                        color={row.category.color}
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="text-sm font-bold text-ink truncate">{row.category.name}</p>
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                            row.isCustomBudget
                              ? 'bg-ochre-soft text-ochre'
                              : 'bg-muted text-ink-muted'
                          }`}
                        >
                          {row.isCustomBudget ? 'Custom' : 'Auto'}
                        </span>
                      </div>
                      <p className="text-[11px] text-ink-muted tabular-nums">
                        {row.txCount} {row.txCount === 1 ? 'transaction' : 'transactions'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeClass}`}>
                      {statusText}
                    </span>
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCatId(row.category.id);
                          setCatBudgetRaw(
                            row.budget > 0 ? formatRupiahInput(String(row.budget)) : ''
                          );
                        }}
                        aria-label={`Edit budget for ${row.category.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-hover hover:text-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Budget Editor */}
                {isEditing ? (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        autoFocus
                        value={catBudgetRaw}
                        onChange={(e) => setCatBudgetRaw(formatRupiahInput(e.target.value))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveCatBudget(row.category.id);
                          if (e.key === 'Escape') setEditingCatId(null);
                        }}
                        placeholder="Set monthly limit (Rp)"
                        className="flex-1 rounded-lg border border-espresso bg-card px-2.5 py-1.5 font-mono text-xs font-bold text-ink focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => saveCatBudget(row.category.id)}
                        aria-label="Save category budget"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-income text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCatId(null)}
                        aria-label="Cancel category budget edit"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-ink-secondary"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {row.isCustomBudget ? (
                      <button
                        type="button"
                        onClick={() => resetCatBudgetToAuto(row.category.id)}
                        className="text-[11px] font-semibold text-ochre hover:underline"
                      >
                        Reset to auto (~{formatIDR(row.recommendedBudget)})
                      </button>
                    ) : (
                      <p className="text-[11px] text-ink-muted">
                        Locks {row.category.name} for {formatMonthLabel(activeMonthKey, true)}; other Auto categories rebalance to fit.
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                        style={{
                          width: `${row.budget > 0 ? Math.min(100, row.percent) : row.spent > 0 ? 15 : 0}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                      <span className="font-bold text-ink">{formatIDR(row.spent)}</span>
                      <span className="text-ink-secondary">
                        {row.budget > 0
                          ? `of ${formatIDR(row.budget)} (${formatPercent(row.percent, 0)})`
                          : 'Tap edit to set limit'}
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Smart Surplus Allocation Rule */}
      <AllocationRulePanel
        allocation={allocation}
        onJumpToRealize={() => setActiveTab('wealth')}
      />
    </div>
  );
};
