import React, { useState } from 'react';
import { Pencil, Plus, StickyNote, Trash2 } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import type { Expense } from '../../types/finance';
import {
  formatIDR,
  formatMonthLabel,
  formatRupiahInput,
  formatShortDate,
  getLocalTodayDateString,
  parseRupiahInput,
} from '../../utils/format';
import { CategoryIcon } from '../common/CategoryIcon';

interface DayJournalInspectorProps {
  day: number;
  entries: Expense[];
  dayTotal: number;
}

export const DayJournalInspector: React.FC<DayJournalInspectorProps> = ({
  day,
  entries,
  dayTotal,
}) => {
  const { state, activeMonthKey, addExpense, openQuickAdd, deleteExpense } = useFinance();
  const activeCategories = state.categories.filter((c) => !c.isArchived);
  const catMap = new Map(state.categories.map((c) => [c.id, c]));

  const todayStr = getLocalTodayDateString();
  const [entryDate, setEntryDate] = useState<string>(todayStr);
  const [quickCat, setQuickCat] = useState<string>(activeCategories[0]?.id ?? 'cat-daily-meal');
  const [quickAmountRaw, setQuickAmountRaw] = useState<string>('');
  const [quickNote, setQuickNote] = useState<string>('');
  const [quickError, setQuickError] = useState<string>('');

  const isTodaySelected = entryDate === todayStr;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseRupiahInput(quickAmountRaw);
    if (amount <= 0) {
      setQuickError('Enter an amount > Rp 0.');
      return;
    }
    setQuickError('');
    const now = new Date();
    addExpense({
      date: entryDate || todayStr,
      time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      categoryId: quickCat || activeCategories[0]?.id || 'cat-others',
      amount,
      note: quickNote.trim() || undefined,
    });
    setQuickAmountRaw('');
    setQuickNote('');
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Day Journal Card */}
      <article className="rounded-2xl border border-line bg-card p-5">
        <header className="flex items-start justify-between gap-2 pb-3 border-b border-line">
          <div>
            <h3 className="font-headline text-lg font-bold text-ink">
              Day {String(day).padStart(2, '0')} Journal
            </h3>
            <p className="text-xs text-ink-secondary tabular-nums mt-0.5">
              {formatMonthLabel(activeMonthKey, true)} · Subtotal:{' '}
              <span className="font-mono font-bold text-ink">{formatIDR(dayTotal)}</span> ·{' '}
              {entries.length} {entries.length === 1 ? 'note' : 'notes'}
            </p>
          </div>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-ochre-soft text-ochre">
            <StickyNote className="h-4 w-4" />
          </span>
        </header>

        <div className="mt-3 space-y-2.5 max-h-[280px] overflow-y-auto pr-0.5">
          {entries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-subtle/70 px-4 py-5 text-center">
              <p className="text-xs font-semibold text-income">No-Spend Day (Rp 0)</p>
              <p className="text-[11px] text-ink-muted mt-0.5">
                Nothing spent on Day {String(day).padStart(2, '0')} yet.
              </p>
            </div>
          ) : (
            entries.map((entry, idx) => {
              const cat = catMap.get(entry.categoryId);
              return (
                <div
                  key={entry.id}
                  className="group flex items-start justify-between gap-3 rounded-xl border border-line bg-subtle px-3 py-2.5 hover:border-line-strong transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-ochre-soft px-1.5 py-0.5 font-mono text-[10px] font-bold text-ochre tabular-nums">
                        [{idx + 1}]
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-secondary truncate">
                        {cat && (
                          <CategoryIcon name={cat.icon} className="h-3 w-3 shrink-0" color={cat.color} />
                        )}
                        {cat?.name ?? 'Others'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-ink break-words">
                      {entry.note || (
                        <span className="italic text-ink-muted">No note added</span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="font-mono text-xs sm:text-sm font-bold text-ink tabular-nums">
                      {formatIDR(entry.amount)}
                    </span>
                    <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => openQuickAdd({ mode: 'expense', editingExpense: entry })}
                        aria-label="Edit expense"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-hover hover:text-ink"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExpense(entry.id)}
                        aria-label="Delete expense"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-muted hover:bg-expense-soft hover:text-expense"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </article>

      {/* Inline Quick Journal Entry */}
      <article className="rounded-2xl border border-line bg-card p-5">
        <header className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="font-headline text-base font-bold text-ink">Quick Journal Entry</h3>
            <p className="text-[11px] text-ink-muted">
              Defaults to today even while browsing other months
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-income-soft px-2 py-0.5 font-mono text-[10px] font-bold text-income">
            {isTodaySelected ? `Today · ${formatShortDate(todayStr)}` : formatShortDate(entryDate)}
          </span>
        </header>

        <form onSubmit={handleQuickAdd} className="space-y-3">
          <div className="flex items-end gap-2">
            <label className="block flex-1">
              <span className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                Entry Date
              </span>
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value || todayStr)}
                className="w-full rounded-lg border border-line bg-subtle px-2.5 py-2 font-mono text-xs font-medium text-ink focus:border-espresso focus:outline-none"
              />
            </label>
            {!isTodaySelected && (
              <button
                type="button"
                onClick={() => setEntryDate(todayStr)}
                className="min-h-[34px] shrink-0 rounded-lg border border-line bg-card px-2.5 text-[11px] font-semibold text-income hover:bg-income-soft transition-colors"
              >
                Today
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                Category
              </span>
              <select
                value={quickCat}
                onChange={(e) => setQuickCat(e.target.value)}
                className="w-full rounded-lg border border-line bg-subtle px-2.5 py-2 text-xs font-medium text-ink focus:border-espresso focus:outline-none"
              >
                {activeCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                Amount (Rp)
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={quickAmountRaw}
                onChange={(e) => {
                  setQuickAmountRaw(formatRupiahInput(e.target.value));
                  if (quickError) setQuickError('');
                }}
                placeholder="25.000"
                className={`w-full rounded-lg border bg-subtle px-2.5 py-2 font-mono text-xs font-bold text-ink placeholder:text-ink-muted/60 focus:outline-none tabular-nums ${
                  quickError ? 'border-expense' : 'border-line focus:border-espresso'
                }`}
              />
            </label>
          </div>
          {quickError && <p className="text-[11px] font-medium text-expense -mt-1">{quickError}</p>}

          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-ink-secondary">
              Journal Note
            </span>
            <input
              type="text"
              value={quickNote}
              onChange={(e) => setQuickNote(e.target.value)}
              placeholder="e.g. ayam madura + traktir gojek"
              className="w-full rounded-lg border border-line bg-subtle px-3 py-2 text-xs text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none"
            />
          </label>

          <button
            type="submit"
            className="w-full inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-espresso text-on-espresso text-xs font-bold hover:opacity-90 transition-opacity"
          >
            <Plus className="h-3.5 w-3.5" />
            {isTodaySelected
              ? `Add Expense · Today (${formatShortDate(todayStr)})`
              : `Add Expense · ${formatShortDate(entryDate)}`}
          </button>
        </form>
      </article>
    </div>
  );
};
