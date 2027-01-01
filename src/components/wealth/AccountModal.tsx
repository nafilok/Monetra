import React, { useEffect, useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import type { WealthAccount, WealthGroup } from '../../types/finance';
import { CurrencyInput } from '../common/CurrencyInput';
import { Modal } from '../common/Modal';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  editingAccount?: WealthAccount | null;
}

const GROUP_OPTIONS: { id: WealthGroup; label: string; desc: string }[] = [
  { id: 'cash', label: 'Cash / Bank', desc: 'Liquid bank account or cash' },
  { id: 'ewallet', label: 'E-Wallet', desc: 'GoPay, OVO, Dana, ShopeePay' },
  { id: 'emergency', label: 'Emergency Fund', desc: 'Money market / RDPU reserve' },
  { id: 'investment', label: 'Investment', desc: 'Stocks, mutual funds, bonds, gold, crypto' },
  { id: 'liability', label: 'Liability', desc: 'Debt or installment (reduces Net Worth)' },
];

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  onClose,
  editingAccount = null,
}) => {
  const { addWealthAccount, updateWealthAccount } = useFinance();
  const [name, setName] = useState('');
  const [group, setGroup] = useState<WealthGroup>('cash');
  const [institution, setInstitution] = useState('');
  const [balance, setBalance] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingAccount) {
      setName(editingAccount.name);
      setGroup(editingAccount.group);
      setInstitution(editingAccount.institution ?? '');
      setBalance(editingAccount.balance);
    } else {
      setName('');
      setGroup('investment');
      setInstitution('');
      setBalance(0);
    }
  }, [open, editingAccount]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Account name is required.');
      return;
    }
    if (editingAccount) {
      updateWealthAccount(editingAccount.id, {
        name: name.trim(),
        group,
        institution: institution.trim() || undefined,
      });
    } else {
      addWealthAccount({
        name: name.trim(),
        group,
        institution: institution.trim() || undefined,
        balance,
      });
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingAccount ? 'Edit Wealth Account' : 'Add Wealth Account'}
      subtitle="Track cash, e-wallets, emergency funds, investments, or liabilities"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-ink-secondary">Account Name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. Bibit SBN, BCA Tahapan, Crypto Wallet"
            className="w-full rounded-lg border border-line bg-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none"
          />
          {error && <p className="mt-1 text-xs font-medium text-expense">{error}</p>}
        </label>

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-ink-secondary">
            Account Group
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {GROUP_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setGroup(opt.id)}
                className={`rounded-xl border p-2.5 text-left transition-all ${
                  group === opt.id
                    ? opt.id === 'liability'
                      ? 'border-expense bg-expense-soft text-expense'
                      : 'border-wealth bg-wealth-soft text-wealth'
                    : 'border-line bg-subtle text-ink-secondary hover:bg-hover'
                }`}
              >
                <span className="block text-xs font-bold">{opt.label}</span>
                <span className="block text-[10px] opacity-80">{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-ink-secondary">
            Institution / Platform (Optional)
          </span>
          <input
            type="text"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            placeholder="e.g. BCA, Bibit, Stockbit, Pegadaian"
            className="w-full rounded-lg border border-line bg-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none"
          />
        </label>

        {!editingAccount && (
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-ink-secondary">
              Initial Balance (IDR)
            </span>
            <CurrencyInput value={balance} onChange={setBalance} placeholder="0" />
          </div>
        )}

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
            {editingAccount ? 'Save Changes' : 'Create Account'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
