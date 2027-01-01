import React, { useEffect, useState } from 'react';
import { CheckCircle2, PiggyBank, TrendingUp } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import type { SurplusAllocationResult } from '../../utils/calculations';
import { formatIDR, formatMonthLabel } from '../../utils/format';
import { CurrencyInput } from '../common/CurrencyInput';
import { Modal } from '../common/Modal';

interface RealizeSurplusModalProps {
  open: boolean;
  onClose: () => void;
  allocation: SurplusAllocationResult;
}

export const RealizeSurplusModal: React.FC<RealizeSurplusModalProps> = ({
  open,
  onClose,
  allocation,
}) => {
  const { state, activeMonthKey, realizeMonthlyAllocation } = useFinance();

  const assetAccounts = state.wealthAccounts.filter((a) => a.group !== 'liability');
  const defaultInvestAcc =
    assetAccounts.find((a) => a.group === 'investment')?.id ?? assetAccounts[0]?.id ?? '';
  const defaultSavingsAcc =
    assetAccounts.find((a) => a.group === 'emergency')?.id ??
    assetAccounts.find((a) => a.group === 'cash')?.id ??
    assetAccounts[0]?.id ??
    '';

  const [investAccountId, setInvestAccountId] = useState(defaultInvestAcc);
  const [savingsAccountId, setSavingsAccountId] = useState(defaultSavingsAcc);
  const [investAmount, setInvestAmount] = useState(allocation.realizableInvest);
  const [savingsAmount, setSavingsAmount] = useState(allocation.realizableSavings);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setInvestAccountId(defaultInvestAcc);
    setSavingsAccountId(defaultSavingsAcc);
    setInvestAmount(allocation.realizableInvest);
    setSavingsAmount(allocation.realizableSavings);
    setError('');
  }, [open, defaultInvestAcc, defaultSavingsAcc, allocation]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (investAmount <= 0 && savingsAmount <= 0) {
      setError('At least one allocation amount must be greater than Rp 0.');
      return;
    }
    if (assetAccounts.length === 0) {
      setError('Please add at least one asset account first.');
      return;
    }
    realizeMonthlyAllocation(
      activeMonthKey,
      investAccountId,
      savingsAccountId,
      investAmount,
      savingsAmount
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Realize ${formatMonthLabel(activeMonthKey)} Allocation`}
      subtitle="Deposit your monthly Investment & Savings surplus straight into your Net Worth accounts"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-wealth/25 bg-wealth-soft/50 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-wealth uppercase tracking-wider">
            <TrendingUp className="h-4 w-4" />
            Investment Allocation
          </div>
          <select
            value={investAccountId}
            onChange={(e) => setInvestAccountId(e.target.value)}
            className="w-full rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink focus:outline-none"
          >
            {assetAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({formatIDR(acc.balance)})
              </option>
            ))}
          </select>
          <CurrencyInput value={investAmount} onChange={setInvestAmount} />
        </div>

        <div className="rounded-xl border border-income/25 bg-income-soft/50 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-income uppercase tracking-wider">
            <PiggyBank className="h-4 w-4" />
            Savings Transfer
          </div>
          <select
            value={savingsAccountId}
            onChange={(e) => setSavingsAccountId(e.target.value)}
            className="w-full rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink focus:outline-none"
          >
            {assetAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({formatIDR(acc.balance)})
              </option>
            ))}
          </select>
          <CurrencyInput value={savingsAmount} onChange={setSavingsAmount} />
        </div>

        {error && <p className="text-xs font-medium text-expense">{error}</p>}

        <div className="rounded-xl border border-line bg-subtle px-3.5 py-2.5 flex items-center justify-between text-xs">
          <span className="font-semibold text-ink-secondary">Total to Realize</span>
          <span className="font-mono text-sm font-bold text-ink tabular-nums">
            {formatIDR(investAmount + savingsAmount)}
          </span>
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-line bg-subtle px-4 text-sm font-semibold text-ink-secondary hover:bg-hover"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={assetAccounts.length === 0}
            className="flex-1 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-income px-4 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            Confirm &amp; Update Net Worth
          </button>
        </div>
      </form>
    </Modal>
  );
};
