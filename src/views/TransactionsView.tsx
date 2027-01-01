import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpDown,
  CalendarDays,
  List,
  Pencil,
  Plus,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { Expense, Income } from '../types/finance';
import { getMonthlyExpenseSummary } from '../utils/calculations';
import { formatDayHeader, formatIDR, formatShortDate } from '../utils/format';
import { CategoryIcon } from '../components/common/CategoryIcon';
import { EmptyState } from '../components/common/EmptyState';
import { SpendingHeatmap } from '../components/transactions/SpendingHeatmap';

type UnifiedRow =
  | { kind: 'expense'; id: string; date: string; time?: string; amount: number; label: string; note?: string; categoryId: string; raw: Expense }
  | { kind: 'income'; id: string; date: string; time?: string; amount: number; label: string; note?: string; incomeType: 'fixed' | 'additional'; raw: Income };

export const TransactionsView: React.FC = () => {
  const {
    state,
    activeMonthKey,
    globalSearch,
    setGlobalSearch,
    openQuickAdd,
    deleteExpense,
    deleteIncome,
  } = useFinance();

  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dayFilter, setDayFilter] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc' | 'category'>('date-desc');
  const [viewMode, setViewMode] = useState<'grouped' | 'table' | 'heatmap'>('grouped');

  const catMap = useMemo(
    () => new Map(state.categories.map((c) => [c.id, c])),
    [state.categories]
  );

  const expenseSummary = useMemo(
    () => getMonthlyExpenseSummary(state.expenses, activeMonthKey),
    [state.expenses, activeMonthKey]
  );

  const allMonthRows = useMemo<UnifiedRow[]>(() => {
    const expRows: UnifiedRow[] = state.expenses
      .filter((e) => e.monthKey === activeMonthKey)
      .map((e) => ({
        kind: 'expense',
        id: e.id,
        date: e.date,
        time: e.time,
        amount: e.amount,
        label: catMap.get(e.categoryId)?.name ?? 'Others',
        note: e.note,
        categoryId: e.categoryId,
        raw: e,
      }));

    const incRows: UnifiedRow[] = state.incomes
      .filter((i) => i.monthKey === activeMonthKey)
      .map((i) => ({
        kind: 'income',
        id: i.id,
        date: i.date,
        amount: i.amount,
        label: i.source,
        note: i.note,
        incomeType: i.type,
        raw: i,
      }));

    return [...expRows, ...incRows];
  }, [state.expenses, state.incomes, activeMonthKey, catMap]);

  const filteredRows = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const list = allMonthRows.filter((row) => {
      if (typeFilter !== 'all' && row.kind !== typeFilter) return false;
      if (categoryFilter !== 'all') {
        if (row.kind !== 'expense' || row.categoryId !== categoryFilter) return false;
      }
      if (dayFilter !== null && Number(row.date.slice(8, 10)) !== dayFilter) return false;
      if (q) {
        const hay = `${row.label} ${row.note ?? ''} ${row.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':
          return a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? '');
        case 'amount-desc':
          return b.amount - a.amount;
        case 'amount-asc':
          return a.amount - b.amount;
        case 'category':
          return a.label.localeCompare(b.label) || b.date.localeCompare(a.date);
        case 'date-desc':
        default:
          return b.date.localeCompare(a.date) || (b.time ?? '').localeCompare(a.time ?? '');
      }
    });
  }, [allMonthRows, typeFilter, categoryFilter, dayFilter, globalSearch, sortBy]);

  // Grouped by date
  const groupedByDate = useMemo(() => {
    const map = new Map<string, UnifiedRow[]>();
    for (const row of filteredRows) {
      const list = map.get(row.date) ?? [];
      list.push(row);
      map.set(row.date, list);
    }
    return Array.from(map.entries()).sort((a, b) =>
      sortBy === 'date-asc' ? a[0].localeCompare(b[0]) : b[0].localeCompare(a[0])
    );
  }, [filteredRows, sortBy]);

  const activeCategories = state.categories.filter((c) => !c.isArchived);
  const filteredExpenseTotal = filteredRows
    .filter((r) => r.kind === 'expense')
    .reduce((s, r) => s + r.amount, 0);
  const filteredIncomeTotal = filteredRows
    .filter((r) => r.kind === 'income')
    .reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Filter & View Toolbar */}
      <section className="rounded-2xl border border-line bg-card p-4 space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search notes, sources, categories (e.g. Nikudon, Gojek, Token listrik)..."
              className="w-full rounded-xl border border-line bg-subtle pl-9 pr-9 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-espresso focus:outline-none"
            />
            {globalSearch && (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Type Segmented */}
            <div className="inline-flex rounded-xl bg-muted p-1">
              {(['all', 'expense', 'income'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTypeFilter(t);
                    if (t === 'income') setCategoryFilter('all');
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    typeFilter === t ? 'bg-card text-ink shadow-sm' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Sort */}
            <label className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-subtle px-2.5 py-2 text-xs">
              <ArrowUpDown className="h-3.5 w-3.5 text-ink-muted shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="bg-transparent font-semibold text-ink focus:outline-none"
              >
                <option value="date-desc">Newest</option>
                <option value="date-asc">Oldest</option>
                <option value="amount-desc">Highest Rp</option>
                <option value="amount-asc">Lowest Rp</option>
                <option value="category">Category A–Z</option>
              </select>
            </label>

            {/* View Mode Toggle */}
            <div className="inline-flex rounded-xl border border-line bg-subtle p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grouped')}
                aria-label="Daily grouped view"
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  viewMode === 'grouped' ? 'bg-card text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Daily</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('heatmap')}
                aria-label="Calendar heatmap view"
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  viewMode === 'heatmap' ? 'bg-card text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Calendar</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Dense table view"
                className={`hidden md:inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                  viewMode === 'table' ? 'bg-card text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>Table</span>
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Pills */}
        {typeFilter !== 'income' && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                categoryFilter === 'all'
                  ? 'bg-espresso text-on-espresso'
                  : 'border border-line bg-subtle text-ink-secondary hover:bg-hover'
              }`}
            >
              All Categories
            </button>
            {activeCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(categoryFilter === cat.id ? 'all' : cat.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  categoryFilter === cat.id
                    ? 'bg-espresso text-on-espresso'
                    : 'border border-line bg-subtle text-ink-secondary hover:bg-hover'
                }`}
              >
                <CategoryIcon
                  name={cat.icon}
                  className="h-3 w-3"
                  color={categoryFilter === cat.id ? undefined : cat.color}
                />
                {cat.name}
              </button>
            ))}
          </div>
        )}

        {/* Active Filter Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line text-xs">
          <div className="flex flex-wrap items-center gap-2 text-ink-secondary">
            <span className="font-semibold text-ink tabular-nums">
              {filteredRows.length} {filteredRows.length === 1 ? 'record' : 'records'}
            </span>
            {dayFilter !== null && (
              <button
                type="button"
                onClick={() => setDayFilter(null)}
                className="inline-flex items-center gap-1 rounded-full bg-ochre-soft px-2.5 py-0.5 font-mono text-[11px] font-bold text-ochre"
              >
                Day {String(dayFilter).padStart(2, '0')}
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
            {filteredIncomeTotal > 0 && (
              <span className="font-bold text-income">
                +{formatIDR(filteredIncomeTotal)}
              </span>
            )}
            <span className="font-bold text-expense">-{formatIDR(filteredExpenseTotal)}</span>
          </div>
        </div>
      </section>

      {/* Optional Calendar Heatmap */}
      {viewMode === 'heatmap' && (
        <SpendingHeatmap
          monthKey={activeMonthKey}
          dailyTotals={expenseSummary.dailyTotals}
          selectedDay={dayFilter}
          onSelectDay={(day) => setDayFilter(dayFilter === day ? null : day)}
        />
      )}

      {/* Results Area */}
      {filteredRows.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching transactions"
          description="Try clearing your search or category filter, or add a new entry for this month."
          actionLabel="Log Transaction"
          onAction={() => openQuickAdd({ mode: 'expense' })}
        />
      ) : viewMode === 'table' ? (
        /* Dense Desktop Table */
        <section className="rounded-2xl border border-line bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-subtle border-b border-line">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    Date
                  </th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    Category / Source
                  </th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    Note
                  </th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted text-right">
                    Amount
                  </th>
                  <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredRows.map((row) => {
                  const cat = row.kind === 'expense' ? catMap.get(row.categoryId) : undefined;
                  return (
                    <tr key={row.id} className="hover:bg-subtle/70 transition-colors">
                      <td className="px-4 py-2.5 whitespace-nowrap font-mono text-xs text-ink-secondary tabular-nums">
                        {formatShortDate(row.date)}
                        {row.time ? <span className="text-ink-muted ml-1.5">{row.time}</span> : null}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        {row.kind === 'income' ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-income-soft px-2.5 py-0.5 text-xs font-semibold text-income">
                            <ArrowDownLeft className="h-3 w-3" />
                            {row.label} ({row.incomeType})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                            <span
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md"
                              style={{ backgroundColor: `${cat?.color ?? '#64748B'}20` }}
                            >
                              <CategoryIcon
                                name={cat?.icon ?? 'Package'}
                                className="h-3.5 w-3.5"
                                color={cat?.color}
                              />
                            </span>
                            {row.label}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-sm text-ink-secondary max-w-[340px] truncate">
                        {row.note || '—'}
                      </td>
                      <td
                        className={`px-4 py-2.5 text-right whitespace-nowrap font-mono text-sm font-bold tabular-nums ${
                          row.kind === 'income' ? 'text-income' : 'text-ink'
                        }`}
                      >
                        {row.kind === 'income' ? '+' : ''}
                        {formatIDR(row.amount)}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              row.kind === 'expense'
                                ? openQuickAdd({ mode: 'expense', editingExpense: row.raw })
                                : openQuickAdd({ mode: 'income', editingIncome: row.raw })
                            }
                            aria-label="Edit transaction"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-hover hover:text-ink"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              row.kind === 'expense' ? deleteExpense(row.id) : deleteIncome(row.id)
                            }
                            aria-label="Delete transaction"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-expense-soft hover:text-expense"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        /* Daily Grouped Ledger (default for mobile & desktop grouped/heatmap view) */
        <div className="space-y-3.5">
          {groupedByDate.map(([dateStr, items]) => {
            const dayExp = items
              .filter((r) => r.kind === 'expense')
              .reduce((s, r) => s + r.amount, 0);
            const dayInc = items
              .filter((r) => r.kind === 'income')
              .reduce((s, r) => s + r.amount, 0);

            return (
              <section
                key={dateStr}
                className="rounded-2xl border border-line bg-card overflow-hidden"
              >
                <header className="flex items-center justify-between gap-2 bg-subtle px-4 py-2.5 border-b border-line">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-headline text-sm font-bold text-ink truncate">
                      {formatDayHeader(dateStr)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openQuickAdd({ mode: 'expense', date: dateStr })}
                      title={`Add entry on ${dateStr}`}
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-hover hover:text-ink"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono text-xs font-bold tabular-nums">
                    {dayInc > 0 && <span className="text-income">+{formatIDR(dayInc)}</span>}
                    {dayExp > 0 && <span className="text-ink">{formatIDR(dayExp)}</span>}
                  </div>
                </header>

                <ul className="divide-y divide-line">
                  {items.map((row, idx) => {
                    const cat = row.kind === 'expense' ? catMap.get(row.categoryId) : undefined;
                    return (
                      <li
                        key={row.id}
                        className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-subtle/50 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          {row.kind === 'income' ? (
                            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-income-soft text-income">
                              <ArrowDownLeft className="h-4 w-4" />
                            </span>
                          ) : (
                            <span
                              className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                              style={{ backgroundColor: `${cat?.color ?? '#64748B'}1E` }}
                            >
                              <CategoryIcon
                                name={cat?.icon ?? 'Package'}
                                className="h-4 w-4"
                                color={cat?.color}
                              />
                            </span>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {row.kind === 'expense' && (
                                <span className="rounded bg-ochre-soft px-1.5 py-0.5 font-mono text-[10px] font-bold text-ochre tabular-nums">
                                  [{idx + 1}]
                                </span>
                              )}
                              <span className="text-sm font-semibold text-ink truncate">
                                {row.note || row.label}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-ink-muted truncate">
                              {row.kind === 'income'
                                ? `${row.label} · ${row.incomeType === 'fixed' ? 'Fixed Income' : 'Additional Income'}`
                                : `${row.label}${row.time ? ` · ${row.time}` : ''}`}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span
                            className={`font-mono text-sm font-bold tabular-nums ${
                              row.kind === 'income' ? 'text-income' : 'text-ink'
                            }`}
                          >
                            {row.kind === 'income' ? '+' : ''}
                            {formatIDR(row.amount)}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                row.kind === 'expense'
                                  ? openQuickAdd({ mode: 'expense', editingExpense: row.raw })
                                  : openQuickAdd({ mode: 'income', editingIncome: row.raw })
                              }
                              aria-label="Edit transaction"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-hover hover:text-ink"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                row.kind === 'expense' ? deleteExpense(row.id) : deleteIncome(row.id)
                              }
                              aria-label="Delete transaction"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-expense-soft hover:text-expense"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
