import React, { useEffect, useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import type { WealthAccount } from '../../types/finance';
import { formatIDR } from '../../utils/format';
import { CurrencyInput } from '../common/CurrencyInput';
import { Modal } from '../common/Modal';

interface UpdateBalanceModalProps {
  account: WealthAccount | null;
  onClose: () => void;
}

export const UpdateBalanceModal: React.FC<UpdateBalanceModalProps> = ({ account, onClose }) => {
  const { updateAccountBalance } = useFinance();
  const [balance, setBalance] = useState(0);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!account) return;
    setBalance(account.balance);
    setReason('');
  }, [account]);

  if (!account) return null;

  const delta = balance - account.balance;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateAccountBalance(account.id, balance, reason || 'Manual balance update');
    onClose();
  };

  return (
    <Modal
      open={Boolean(account)}
      onClose={onClose}
      title={`Update ${account.name}`}
      subtitle={`Current balance: ${formatIDR(account.balance)}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-ink-secondary">
            New Balance (IDR)
          </span>
          <CurrencyInput value={balance} onChange={setBalance} autoFocus />
          <p className="mt-1.5 font-mono text-xs tabular-nums">
            Change:{' '}
            <span
              className={`font-bold ${
                delta > 0 ? 'text-income' : delta < 0 ? 'text-expense' : 'text-ink-muted'
              }`}
            >
              {formatIDR(delta, { showSign: true })}
            </span>
          </p>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-ink-secondary">
            Log Reason / Note
          </span>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Monthly check-in, market gain, installment paid"
            className="w-full rounded-lg border border-line bg-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none"
          />
        </label>

        <div className="flex items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-line bg-subtle px-4 text-sm font-semibold text-ink-secondary hover:bg-hover"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[44px] rounded-xl bg-wealth px-4 text-sm font-bold text-white hover:opacity-90"
          >
            Update &amp; Log Balance
          </button>
        </div>
      </form>
    </Modal>
  );
};
