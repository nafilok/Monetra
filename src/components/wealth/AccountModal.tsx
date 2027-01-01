import React, { useEffect, useMemo, useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import type { WealthAccount, WealthGroup } from '../../types/finance';
import {
  getAccountCardStyle,
  getWealthAccountColor,
  normalizeInstitutionKey,
} from '../../utils/institutionColors';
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
  const { state, theme, addWealthAccount, updateWealthAccount } = useFinance();
  const [name, setName] = useState('');
  const [group, setGroup] = useState<WealthGroup>('cash');
  const [institution, setInstitution] = useState('');
  const [balance, setBalance] = useState(0);
  const [error, setError] = useState('');

  const existingInstitutions = useMemo(() => {
    const seen = new Map<string, { label: string; group: WealthGroup }>();
    for (const acc of state.wealthAccounts) {
      const key = normalizeInstitutionKey(acc.institution);
      if (key && !seen.has(key)) {
        seen.set(key, { label: acc.institution!.trim(), group: acc.group });
      }
    }
    return Array.from(seen.values());
  }, [state.wealthAccounts]);

  const previewPalette = useMemo(() => {
    const instTheme = getWealthAccountColor(institution, group);
    return getAccountCardStyle(instTheme, theme);
  }, [institution, group, theme]);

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

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="account-institution"
              className="text-xs font-semibold text-ink-secondary"
            >
              Institution / Platform (Optional)
            </label>
            <span
              style={previewPalette.badgeStyle}
              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: previewPalette.dotColor }}
              />
              {institution.trim() ? institution.trim() : 'Group Color'}
            </span>
          </div>
          <input
            id="account-institution"
            type="text"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            placeholder="e.g. BCA, Bibit, Stockbit, Pegadaian"
            className="w-full rounded-lg border border-line bg-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none"
          />
          {existingInstitutions.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-semibold text-ink-muted mr-0.5">Reuse:</span>
              {existingInstitutions.map((item) => {
                const isSelected =
                  normalizeInstitutionKey(institution) === normalizeInstitutionKey(item.label);
                const chipStyle = getAccountCardStyle(
                  getWealthAccountColor(item.label, item.group),
                  theme
                );
                return (
                  <button
                    key={normalizeInstitutionKey(item.label)}
                    type="button"
                    onClick={() => setInstitution(item.label)}
                    style={chipStyle.badgeStyle}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition-all ${
                      isSelected ? 'ring-2 ring-espresso/40 scale-[1.03]' : 'opacity-85 hover:opacity-100'
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: chipStyle.dotColor }}
                    />
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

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
