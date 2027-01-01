import React from 'react';
import { ArrowRight, PiggyBank, TrendingUp } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import type { AdditionalIncomeTarget } from '../../types/finance';
import type { SurplusAllocationResult } from '../../utils/calculations';
import { formatIDR } from '../../utils/format';

interface AllocationRulePanelProps {
  allocation: SurplusAllocationResult;
  onJumpToRealize: () => void;
}

export const AllocationRulePanel: React.FC<AllocationRulePanelProps> = ({
  allocation,
  onJumpToRealize,
}) => {
  const { state, updateAllocationRule, showToast } = useFinance();
  const rule = state.allocationRule;

  const handleInvestChange = (pct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    updateAllocationRule({
      investPercentFromFixedSavings: clamped,
      savingsPercentFromFixedSavings: 100 - clamped,
    });
  };

  const handleTargetChange = (target: AdditionalIncomeTarget) => {
    updateAllocationRule({ additionalIncomeTarget: target });
    showToast('Surplus allocation rule updated.', 'info');
  };

  const targetOptions: { id: AdditionalIncomeTarget; label: string; desc: string }[] = [
    { id: 'invest', label: '100% Invest', desc: 'Compound extra income' },
    { id: 'savings', label: '100% Savings', desc: 'Boost liquid cash buffer' },
    { id: 'split', label: 'Split Ratio', desc: `Follow ${rule.investPercentFromFixedSavings}/${rule.savingsPercentFromFixedSavings}` },
  ];

  return (
    <section className="rounded-2xl border border-line bg-card p-5 sm:p-6 space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-lg font-bold text-ink">Smart Surplus Allocation</h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Automatic monthly rule: <span className="font-mono">Surplus = Total Income − Total Expenses</span>
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 border font-mono text-sm font-bold tabular-nums ${
            allocation.isDeficit
              ? 'border-expense/30 bg-expense-soft text-expense'
              : 'border-income/30 bg-income-soft text-income'
          }`}
        >
          <span>{allocation.isDeficit ? 'Deficit:' : 'Surplus:'}</span>
          <span>{formatIDR(allocation.totalSurplus, { showSign: true })}</span>
        </div>
      </header>

      {/* Split Ratio Slider */}
      <div className="rounded-xl border border-line bg-subtle p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
            Fixed Savings Split Ratio
          </span>
          <div className="flex items-center gap-3 font-mono text-xs font-bold tabular-nums">
            <span className="text-wealth">Invest {rule.investPercentFromFixedSavings}%</span>
            <span className="text-ink-muted">/</span>
            <span className="text-income">Savings {rule.savingsPercentFromFixedSavings}%</span>
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={rule.investPercentFromFixedSavings}
          onChange={(e) => handleInvestChange(Number(e.target.value))}
          aria-label="Investment allocation percentage"
          className="w-full accent-indigo-600 cursor-pointer"
        />

        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="bg-wealth transition-all"
            style={{ width: `${rule.investPercentFromFixedSavings}%` }}
          />
          <div
            className="bg-income transition-all"
            style={{ width: `${rule.savingsPercentFromFixedSavings}%` }}
          />
        </div>
      </div>

      {/* Additional Income Routing */}
      <div className="space-y-2">
        <span className="block text-xs font-bold uppercase tracking-wider text-ink-secondary">
          Additional Income Routing ({formatIDR(allocation.additionalIncome)})
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {targetOptions.map((opt) => {
            const active = rule.additionalIncomeTarget === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleTargetChange(opt.id)}
                className={`rounded-xl border px-3.5 py-3 text-left transition-all ${
                  active
                    ? 'border-wealth bg-wealth-soft text-wealth ring-1 ring-wealth/30'
                    : 'border-line bg-subtle text-ink-secondary hover:bg-hover hover:text-ink'
                }`}
              >
                <span className="block text-xs font-bold">{opt.label}</span>
                <span className="block text-[11px] opacity-80 mt-0.5">{opt.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Preview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-wealth/25 bg-wealth-soft/50 p-4">
          <div className="flex items-center gap-2 text-wealth">
            <TrendingUp className="h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Allocation for Invest</span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-ink tabular-nums">
            {formatIDR(allocation.investAmount)}
          </p>
          <p className="mt-1 text-[11px] text-ink-secondary">
            {allocation.isDeficit
              ? 'No positive surplus available to invest this month.'
              : rule.additionalIncomeTarget === 'invest'
              ? `Includes 100% of Additional Income (${formatIDR(allocation.additionalIncome)})`
              : `${rule.investPercentFromFixedSavings}% of eligible savings`}
          </p>
        </div>

        <div className="rounded-xl border border-income/25 bg-income-soft/50 p-4">
          <div className="flex items-center gap-2 text-income">
            <PiggyBank className="h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Transfer to Savings</span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-ink tabular-nums">
            {formatIDR(allocation.savingsAmount)}
          </p>
          <p className="mt-1 text-[11px] text-ink-secondary">
            {allocation.isDeficit
              ? 'Deficit month — review expenses to return positive.'
              : rule.additionalIncomeTarget === 'savings'
              ? `Includes 100% of Additional Income (${formatIDR(allocation.additionalIncome)})`
              : `${rule.savingsPercentFromFixedSavings}% of eligible savings`}
          </p>
        </div>
      </div>

      {!allocation.isDeficit && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onJumpToRealize}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-wealth px-4 py-2 text-sm font-bold text-white hover:opacity-90 transition-opacity"
          >
            <span>Realize in Net Worth</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
};
