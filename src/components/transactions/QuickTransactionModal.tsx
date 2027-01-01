import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Repeat } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import type { IncomeType } from '../../types/finance';
import { getDefaultDateForMonth } from '../../utils/format';
import { CategoryIcon } from '../common/CategoryIcon';
import { CurrencyInput } from '../common/CurrencyInput';
import { Modal } from '../common/Modal';

const INCOME_SOURCES = [
  'Monthly Allowance & Salary',
  'Hasil Warteg',
  'Freelance Project',
  'Bonus',
  'Gift / Cashback',
];

export const QuickTransactionModal: React.FC = () => {
  const {
    state,
    activeMonthKey,
    quickAdd,
    closeQuickAdd,
    addExpense,
    updateExpense,
    addIncome,
    updateIncome,
  } = useFinance();

  const [mode, setMode] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState<number>(0);
  const [date, setDate] = useState<string>('');
  const [time, setTime] = useState<string>('12:30');
  const [categoryId, setCategoryId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [incomeType, setIncomeType] = useState<IncomeType>('fixed');
  const [source, setSource] = useState<string>('');
  const [isRecurring, setIsRecurring] = useState<boolean>(true);
  const [errors, setErrors] = useState<{ amount?: string; category?: string; source?: string }>({});

  const editingExpense = quickAdd?.editingExpense ?? null;
  const editingIncome = quickAdd?.editingIncome ?? null;
  const isEditing = Boolean(editingExpense || editingIncome);

  useEffect(() => {
    if (!quickAdd) return;
    setErrors({});
    if (editingExpense) {
      setMode('expense');
      setAmount(editingExpense.amount);
      setDate(editingExpense.date);
      setTime(editingExpense.time ?? '12:30');
      setCategoryId(editingExpense.categoryId);
      setNote(editingExpense.note ?? '');
    } else if (editingIncome) {
      setMode('income');
      setAmount(editingIncome.amount);
      setDate(editingIncome.date);
      setIncomeType(editingIncome.type);
      setSource(editingIncome.source);
      setNote(editingIncome.note ?? '');
      setIsRecurring(Boolean(editingIncome.isRecurring));
    } else {
      setMode(quickAdd.mode);
      setAmount(0);
      setDate(quickAdd.date ?? getDefaultDateForMonth(activeMonthKey));
      const now = new Date();
      setTime(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      );
      const firstActive = state.categories.find((c) => !c.isArchived);
      setCategoryId(firstActive?.id ?? '');
      setNote('');
      setIncomeType('additional');
      setSource('');
      setIsRecurring(true);
    }
  }, [quickAdd, editingExpense, editingIncome, activeMonthKey, state.categories]);

  const selectableCategories = state.categories.filter(
    (c) => !c.isArchived || c.id === editingExpense?.categoryId
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};

    if (!amount || amount <= 0) {
      nextErrors.amount = 'Please enter an amount greater than Rp 0.';
    }

    if (mode === 'expense') {
      if (!categoryId) {
        nextErrors.category = 'Please choose a category.';
      }
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        return;
      }
      if (editingExpense) {
        updateExpense(editingExpense.id, {
          amount,
          date,
          time,
          categoryId,
          note: note.trim() || undefined,
        });
      } else {
        addExpense({
          amount,
          date,
          time,
          categoryId,
          note: note.trim() || undefined,
        });
      }
    } else {
      if (!source.trim()) {
        nextErrors.source = 'Please enter an income source.';
      }
      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        return;
      }
      if (editingIncome) {
        updateIncome(editingIncome.id, {
          amount,
          date,
          type: incomeType,
          source: source.trim(),
          note: note.trim() || undefined,
          isRecurring: incomeType === 'fixed' ? isRecurring : false,
        });
      } else {
        addIncome({
          amount,
          date,
          type: incomeType,
          source: source.trim(),
          note: note.trim() || undefined,
          isRecurring: incomeType === 'fixed' ? isRecurring : false,
        });
      }
    }

    closeQuickAdd();
  };

  return (
    <Modal
      open={Boolean(quickAdd)}
      onClose={closeQuickAdd}
      title={
        isEditing
          ? mode === 'expense'
            ? 'Edit Expense'
            : 'Edit Income'
          : 'Log Transaction'
      }
      subtitle="Fast Rupiah entry — auto-formatted as you type"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Segmented Type Toggle */}
        {!isEditing && (
          <div className="grid grid-cols-2 rounded-xl bg-muted p-1">
            <button
              type="button"
              onClick={() => {
                setMode('expense');
                setErrors({});
              }}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-all ${
                mode === 'expense'
                  ? 'bg-card text-expense shadow-sm'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              Expense
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('income');
                setErrors({});
              }}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-sm font-semibold transition-all ${
                mode === 'income'
                  ? 'bg-card text-income shadow-sm'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4" />
              Income
            </button>
          </div>
        )}

        {/* Amount */}
        <div>
          <label htmlFor="tx-amount" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
            Amount (IDR)
          </label>
          <CurrencyInput
            id="tx-amount"
            value={amount}
            onChange={(val) => {
              setAmount(val);
              if (errors.amount) setErrors((p) => ({ ...p, amount: undefined }));
            }}
            autoFocus
            showQuickChips
            error={errors.amount}
          />
        </div>

        {mode === 'expense' ? (
          <>
            {/* Category Selector Grid */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-ink-secondary">Category</span>
              <div className="grid grid-cols-2 gap-1.5 max-h-[240px] overflow-y-auto pr-1">
                {selectableCategories.map((cat) => {
                  const selected = categoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setCategoryId(cat.id);
                        if (errors.category) setErrors((p) => ({ ...p, category: undefined }));
                      }}
                      className={`flex min-h-[40px] items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition-all ${
                        selected
                          ? 'border-espresso bg-ochre-soft/70 text-ink ring-1 ring-espresso/20'
                          : 'border-line bg-subtle text-ink-secondary hover:bg-hover hover:text-ink'
                      }`}
                    >
                      <span
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
                        style={{ backgroundColor: `${cat.color}1F` }}
                      >
                        <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" color={cat.color} />
                      </span>
                      <span className="truncate">{cat.name}</span>
                    </button>
                  );
                })}
              </div>
              {errors.category && (
                <p className="mt-1 text-xs font-medium text-expense">{errors.category}</p>
              )}
            </div>

            {/* Date & Time */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="tx-date"
                  className="mb-1.5 block text-xs font-semibold text-ink-secondary"
                >
                  Date
                </label>
                <input
                  id="tx-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-line bg-subtle px-3 py-2.5 text-sm text-ink focus:border-espresso focus:outline-none focus:ring-2 focus:ring-espresso/15"
                />
              </div>
              <div>
                <label
                  htmlFor="tx-time"
                  className="mb-1.5 block text-xs font-semibold text-ink-secondary"
                >
                  Time
                </label>
                <input
                  id="tx-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full rounded-lg border border-line bg-subtle px-3 py-2.5 text-sm text-ink focus:border-espresso focus:outline-none focus:ring-2 focus:ring-espresso/15"
                />
              </div>
            </div>

            {/* Note */}
            <div>
              <label
                htmlFor="tx-note"
                className="mb-1.5 block text-xs font-semibold text-ink-secondary"
              >
                Journal Note / Detail
              </label>
              <input
                id="tx-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Moku Moku Nikudon, Token listrik, Gojek + KRL"
                className="w-full rounded-lg border border-line bg-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none focus:ring-2 focus:ring-espresso/15"
              />
            </div>
          </>
        ) : (
          <>
            {/* Income Type */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                Income Type
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIncomeType('fixed')}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                    incomeType === 'fixed'
                      ? 'border-income bg-income-soft text-income ring-1 ring-income/30'
                      : 'border-line bg-subtle text-ink-secondary hover:bg-hover'
                  }`}
                >
                  <span className="text-xs font-bold">Fixed Income</span>
                  <span className="text-[11px] opacity-80 mt-0.5">Salary / monthly allowance</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIncomeType('additional')}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                    incomeType === 'additional'
                      ? 'border-income bg-income-soft text-income ring-1 ring-income/30'
                      : 'border-line bg-subtle text-ink-secondary hover:bg-hover'
                  }`}
                >
                  <span className="text-xs font-bold">Additional Income</span>
                  <span className="text-[11px] opacity-80 mt-0.5">Bonus, side business, gifts</span>
                </button>
              </div>
            </div>

            {/* Source */}
            <div>
              <label
                htmlFor="inc-source"
                className="mb-1.5 block text-xs font-semibold text-ink-secondary"
              >
                Source
              </label>
              <input
                id="inc-source"
                type="text"
                value={source}
                onChange={(e) => {
                  setSource(e.target.value);
                  if (errors.source) setErrors((p) => ({ ...p, source: undefined }));
                }}
                placeholder="e.g. Monthly Salary, Hasil Warteg, Freelance"
                className={`w-full rounded-lg border bg-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none focus:ring-2 ${
                  errors.source
                    ? 'border-expense focus:ring-expense/25'
                    : 'border-line focus:border-espresso focus:ring-espresso/15'
                }`}
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {INCOME_SOURCES.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setSource(preset);
                      if (preset === 'Monthly Allowance & Salary') setIncomeType('fixed');
                      else setIncomeType('additional');
                      setErrors((p) => ({ ...p, source: undefined }));
                    }}
                    className="rounded-full border border-line bg-card px-2.5 py-0.5 text-[11px] font-medium text-ink-secondary hover:bg-hover hover:text-ink"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              {errors.source && (
                <p className="mt-1 text-xs font-medium text-expense">{errors.source}</p>
              )}
            </div>

            {/* Date + Recurring toggle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label
                  htmlFor="inc-date"
                  className="mb-1.5 block text-xs font-semibold text-ink-secondary"
                >
                  Date
                </label>
                <input
                  id="inc-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-line bg-subtle px-3 py-2.5 text-sm text-ink focus:border-espresso focus:outline-none focus:ring-2 focus:ring-espresso/15"
                />
              </div>

              {incomeType === 'fixed' && (
                <label className="flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-subtle px-3 py-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={isRecurring}
                    onChange={(e) => setIsRecurring(e.target.checked)}
                    className="h-4 w-4 rounded border-line-strong text-income focus:ring-income"
                  />
                  <Repeat className="h-3.5 w-3.5 text-income shrink-0" />
                  <span>Recurring (auto-carry)</span>
                </label>
              )}
            </div>

            {/* Optional Note */}
            <div>
              <label
                htmlFor="inc-note"
                className="mb-1.5 block text-xs font-semibold text-ink-secondary"
              >
                Note (Optional)
              </label>
              <input
                id="inc-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Any extra context..."
                className="w-full rounded-lg border border-line bg-subtle px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none focus:ring-2 focus:ring-espresso/15"
              />
            </div>
          </>
        )}

        {/* Submit */}
        <div className="flex items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={closeQuickAdd}
            className="min-h-[44px] rounded-xl border border-line bg-subtle px-4 text-sm font-semibold text-ink-secondary hover:bg-hover transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className={`flex-1 min-h-[44px] rounded-xl px-4 text-sm font-bold text-white transition-opacity hover:opacity-90 ${
              mode === 'income' ? 'bg-emerald-700' : 'bg-espresso text-on-espresso'
            }`}
          >
            {isEditing
              ? 'Save Changes'
              : mode === 'income'
              ? 'Save Income'
              : 'Save Expense'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
