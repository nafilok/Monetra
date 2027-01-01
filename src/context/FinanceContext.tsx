import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createEmptyState, createSeedState } from '../data/seedData';
import {
  localStorageAdapter,
  loadStoredTheme,
  saveStoredTheme,
} from '../storage/storageAdapter';
import type {
  AllocationRule,
  Category,
  Expense,
  Income,
  MonetraState,
  NavTab,
  ToastMessage,
  WealthAccount,
  WealthSnapshot,
} from '../types/finance';
import { generateId, getMonthKeyFromDate, shiftMonth } from '../utils/format';

export interface QuickAddConfig {
  mode: 'expense' | 'income';
  date?: string;
  editingIncome?: Income | null;
  editingExpense?: Expense | null;
}

interface FinanceContextValue {
  state: MonetraState;
  activeMonthKey: string;
  setActiveMonthKey: (key: string) => void;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  selectedDay: number | null;
  setSelectedDay: (day: number | null) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  quickAdd: QuickAddConfig | null;
  openQuickAdd: (config?: Partial<QuickAddConfig>) => void;
  closeQuickAdd: () => void;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  categoryManagerOpen: boolean;
  setCategoryManagerOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  showToast: (
    message: string,
    type?: ToastMessage['type'],
    options?: { onUndo?: () => void; undoLabel?: string }
  ) => void;

  // Income actions
  addIncome: (data: Omit<Income, 'id' | 'monthKey' | 'createdAt'>) => void;
  updateIncome: (id: string, data: Partial<Omit<Income, 'id' | 'createdAt'>>) => void;
  deleteIncome: (id: string) => void;
  carryRecurringIncome: (targetMonthKey: string) => number;
  pendingRecurringCarryTotal: number;

  // Expense actions
  addExpense: (data: Omit<Expense, 'id' | 'monthKey' | 'createdAt'>) => void;
  updateExpense: (id: string, data: Partial<Omit<Expense, 'id' | 'createdAt'>>) => void;
  deleteExpense: (id: string) => void;

  // Category actions
  addCategory: (data: Omit<Category, 'id' | 'isCustom' | 'isArchived'>) => void;
  updateCategory: (id: string, data: Partial<Omit<Category, 'id'>>) => void;
  toggleArchiveCategory: (id: string) => void;

  // Allocation / budget rules
  updateAllocationRule: (patch: Partial<AllocationRule>) => void;

  // Wealth actions
  addWealthAccount: (data: Omit<WealthAccount, 'id' | 'updatedAt'>) => void;
  updateWealthAccount: (id: string, data: Partial<Omit<WealthAccount, 'id'>>) => void;
  deleteWealthAccount: (id: string) => void;
  updateAccountBalance: (accountId: string, newBalance: number, reason: string) => void;
  realizeMonthlyAllocation: (
    monthKey: string,
    investAccountId: string,
    savingsAccountId: string,
    investAmount: number,
    savingsAmount: number
  ) => void;

  // Data management
  importFullState: (nextState: MonetraState) => void;
  importCSVEntries: (incomesToAdd: Income[], expensesToAdd: Expense[]) => void;
  loadDemoData: () => void;
  resetToEmpty: () => void;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function syncSnapshot(
  snapshots: WealthSnapshot[],
  accounts: WealthAccount[],
  monthKey: string
): WealthSnapshot[] {
  let totalAssets = 0;
  let totalLiabilities = 0;
  for (const a of accounts) {
    if (a.group === 'liability') totalLiabilities += a.balance;
    else totalAssets += a.balance;
  }
  const snap: WealthSnapshot = {
    monthKey,
    totalAssets,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
  };
  const idx = snapshots.findIndex((s) => s.monthKey === monthKey);
  if (idx >= 0) {
    const next = [...snapshots];
    next[idx] = snap;
    return next.sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }
  return [...snapshots, snap].sort((a, b) => a.monthKey.localeCompare(b.monthKey));
}

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<MonetraState>(() => {
    return localStorageAdapter.load() ?? createSeedState();
  });
  const stateRef = useRef(state);
  stateRef.current = state;
  const [activeMonthKey, setActiveMonthKey] = useState<string>('2026-12');
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadStoredTheme());
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [selectedDay, setSelectedDay] = useState<number | null>(12);
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [quickAdd, setQuickAdd] = useState<QuickAddConfig | null>(null);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [categoryManagerOpen, setCategoryManagerOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist state on change
  useEffect(() => {
    localStorageAdapter.save(state);
  }, [state]);

  // Apply theme class to document element
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveStoredTheme(theme);
  }, [theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (
      message: string,
      type: ToastMessage['type'] = 'success',
      options?: { onUndo?: () => void; undoLabel?: string }
    ) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, message, type, ...options }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, options?.onUndo ? 6000 : 3500);
    },
    []
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const openQuickAdd = useCallback((config?: Partial<QuickAddConfig>) => {
    setQuickAdd({
      mode: config?.mode ?? 'expense',
      date: config?.date,
      editingIncome: config?.editingIncome ?? null,
      editingExpense: config?.editingExpense ?? null,
    });
  }, []);

  const closeQuickAdd = useCallback(() => {
    setQuickAdd(null);
  }, []);

  // Global keyboard shortcut: "N" opens Quick Add when not typing in an input
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        openQuickAdd({ mode: 'expense' });
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [openQuickAdd]);

  // Compute whether previous month has recurring fixed income ready to carry into activeMonthKey
  const pendingRecurringCarryTotal = useMemo(() => {
    const hasCurrentFixed = state.incomes.some(
      (i) => i.monthKey === activeMonthKey && i.type === 'fixed'
    );
    if (hasCurrentFixed) return 0;
    const prevKey = shiftMonth(activeMonthKey, -1);
    return state.incomes
      .filter((i) => i.monthKey === prevKey && i.type === 'fixed' && i.isRecurring)
      .reduce((sum, i) => sum + i.amount, 0);
  }, [state.incomes, activeMonthKey]);

  // --- Income Actions ---
  const addIncome = useCallback(
    (data: Omit<Income, 'id' | 'monthKey' | 'createdAt'>) => {
      const item: Income = {
        ...data,
        id: generateId('inc'),
        monthKey: getMonthKeyFromDate(data.date),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, incomes: [item, ...prev.incomes] }));
      showToast(`Income "${item.source}" saved.`, 'success');
    },
    [showToast]
  );

  const updateIncome = useCallback(
    (id: string, data: Partial<Omit<Income, 'id' | 'createdAt'>>) => {
      setState((prev) => ({
        ...prev,
        incomes: prev.incomes.map((item) => {
          if (item.id !== id) return item;
          const nextDate = data.date ?? item.date;
          return {
            ...item,
            ...data,
            monthKey: getMonthKeyFromDate(nextDate),
          };
        }),
      }));
      showToast('Income entry updated.', 'success');
    },
    [showToast]
  );

  const deleteIncome = useCallback(
    (id: string) => {
      const removed = stateRef.current.incomes.find((i) => i.id === id);
      if (!removed) return;
      setState((prev) => ({ ...prev, incomes: prev.incomes.filter((i) => i.id !== id) }));
      showToast(`Deleted income "${removed.source}".`, 'info', {
        undoLabel: 'Undo',
        onUndo: () => {
          setState((prev) => ({
            ...prev,
            incomes: prev.incomes.some((i) => i.id === removed.id)
              ? prev.incomes
              : [removed, ...prev.incomes],
          }));
          showToast('Income restored.', 'success');
        },
      });
    },
    [showToast]
  );

  const carryRecurringIncome = useCallback(
    (targetMonthKey: string): number => {
      const prevKey = shiftMonth(targetMonthKey, -1);
      const templates = state.incomes.filter(
        (i) => i.monthKey === prevKey && i.type === 'fixed' && i.isRecurring
      );
      if (templates.length === 0) return 0;
      const copies: Income[] = templates.map((t) => ({
        ...t,
        id: generateId('inc-rec'),
        date: `${targetMonthKey}-01`,
        monthKey: targetMonthKey,
        createdAt: new Date().toISOString(),
      }));
      setState((prev) => ({
        ...prev,
        incomes: [...copies, ...prev.incomes],
        autoCarriedMonths: prev.autoCarriedMonths.includes(targetMonthKey)
          ? prev.autoCarriedMonths
          : [...prev.autoCarriedMonths, targetMonthKey],
      }));
      showToast(`Carried ${copies.length} recurring fixed income entry to ${targetMonthKey}.`, 'success');
      return copies.length;
    },
    [state.incomes, showToast]
  );

  // --- Expense Actions ---
  const addExpense = useCallback(
    (data: Omit<Expense, 'id' | 'monthKey' | 'createdAt'>) => {
      const item: Expense = {
        ...data,
        id: generateId('exp'),
        monthKey: getMonthKeyFromDate(data.date),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, expenses: [item, ...prev.expenses] }));
      const dayNum = Number(item.date.slice(8, 10));
      if (item.monthKey === activeMonthKey && dayNum >= 1 && dayNum <= 31) {
        setSelectedDay(dayNum);
      }
      showToast(`Expense logged${item.note ? `: ${item.note}` : ''}.`, 'success');
    },
    [activeMonthKey, showToast]
  );

  const updateExpense = useCallback(
    (id: string, data: Partial<Omit<Expense, 'id' | 'createdAt'>>) => {
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((item) => {
          if (item.id !== id) return item;
          const nextDate = data.date ?? item.date;
          return {
            ...item,
            ...data,
            monthKey: getMonthKeyFromDate(nextDate),
          };
        }),
      }));
      showToast('Expense updated.', 'success');
    },
    [showToast]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      const removed = stateRef.current.expenses.find((e) => e.id === id);
      if (!removed) return;
      setState((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
      showToast(
        `Deleted expense${removed.note ? ` "${removed.note}"` : ''}.`,
        'info',
        {
          undoLabel: 'Undo',
          onUndo: () => {
            setState((prev) => ({
              ...prev,
              expenses: prev.expenses.some((e) => e.id === removed.id)
                ? prev.expenses
                : [removed, ...prev.expenses],
            }));
            showToast('Expense restored.', 'success');
          },
        }
      );
    },
    [showToast]
  );

  // --- Category Actions ---
  const addCategory = useCallback(
    (data: Omit<Category, 'id' | 'isCustom' | 'isArchived'>) => {
      const cat: Category = {
        ...data,
        id: generateId('cat-custom'),
        isCustom: true,
        isArchived: false,
      };
      setState((prev) => ({ ...prev, categories: [...prev.categories, cat] }));
      showToast(`Category "${cat.name}" created.`, 'success');
    },
    [showToast]
  );

  const updateCategory = useCallback(
    (id: string, data: Partial<Omit<Category, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === id ? { ...c, ...data } : c)),
      }));
      showToast('Category updated.', 'success');
    },
    [showToast]
  );

  const toggleArchiveCategory = useCallback(
    (id: string) => {
      const target = stateRef.current.categories.find((c) => c.id === id);
      if (!target) return;
      const nextArchived = !target.isArchived;
      setState((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === id ? { ...c, isArchived: nextArchived } : c
        ),
      }));
      showToast(
        nextArchived ? `"${target.name}" archived.` : `"${target.name}" restored.`,
        'info'
      );
    },
    [showToast]
  );

  // --- Allocation Rule Actions ---
  const updateAllocationRule = useCallback(
    (patch: Partial<AllocationRule>) => {
      setState((prev) => ({
        ...prev,
        allocationRule: { ...prev.allocationRule, ...patch },
      }));
    },
    []
  );

  // --- Wealth Actions ---
  const addWealthAccount = useCallback(
    (data: Omit<WealthAccount, 'id' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const acc: WealthAccount = {
        ...data,
        id: generateId('acc'),
        updatedAt: now,
      };
      setState((prev) => {
        const nextAccounts = [...prev.wealthAccounts, acc];
        const nextSnapshots = syncSnapshot(prev.wealthSnapshots, nextAccounts, activeMonthKey);
        const log = {
          id: generateId('wlog'),
          accountId: acc.id,
          accountName: acc.name,
          previousBalance: 0,
          newBalance: acc.balance,
          delta: acc.balance,
          reason: 'Initial account balance',
          monthKey: activeMonthKey,
          createdAt: now,
        };
        return {
          ...prev,
          wealthAccounts: nextAccounts,
          wealthSnapshots: nextSnapshots,
          wealthLogs: [log, ...prev.wealthLogs],
        };
      });
      showToast(`Account "${acc.name}" added.`, 'success');
    },
    [activeMonthKey, showToast]
  );

  const updateWealthAccount = useCallback(
    (id: string, data: Partial<Omit<WealthAccount, 'id'>>) => {
      setState((prev) => {
        const now = new Date().toISOString();
        const nextAccounts = prev.wealthAccounts.map((a) =>
          a.id === id ? { ...a, ...data, updatedAt: now } : a
        );
        return {
          ...prev,
          wealthAccounts: nextAccounts,
          wealthSnapshots: syncSnapshot(prev.wealthSnapshots, nextAccounts, activeMonthKey),
        };
      });
      showToast('Account updated.', 'success');
    },
    [activeMonthKey, showToast]
  );

  const deleteWealthAccount = useCallback(
    (id: string) => {
      const removed = stateRef.current.wealthAccounts.find((a) => a.id === id);
      if (!removed) return;
      setState((prev) => {
        const nextAccounts = prev.wealthAccounts.filter((a) => a.id !== id);
        return {
          ...prev,
          wealthAccounts: nextAccounts,
          wealthSnapshots: syncSnapshot(prev.wealthSnapshots, nextAccounts, activeMonthKey),
        };
      });
      showToast(`Deleted account "${removed.name}".`, 'info', {
        undoLabel: 'Undo',
        onUndo: () => {
          setState((prev) => {
            const nextAccounts = prev.wealthAccounts.some((a) => a.id === removed.id)
              ? prev.wealthAccounts
              : [...prev.wealthAccounts, removed];
            return {
              ...prev,
              wealthAccounts: nextAccounts,
              wealthSnapshots: syncSnapshot(prev.wealthSnapshots, nextAccounts, activeMonthKey),
            };
          });
          showToast('Account restored.', 'success');
        },
      });
    },
    [activeMonthKey, showToast]
  );

  const updateAccountBalance = useCallback(
    (accountId: string, newBalance: number, reason: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.wealthAccounts.find((a) => a.id === accountId);
        if (!target) return prev;
        const nextAccounts = prev.wealthAccounts.map((a) =>
          a.id === accountId ? { ...a, balance: newBalance, updatedAt: now } : a
        );
        const log = {
          id: generateId('wlog'),
          accountId: target.id,
          accountName: target.name,
          previousBalance: target.balance,
          newBalance,
          delta: newBalance - target.balance,
          reason: reason.trim() || 'Manual balance update',
          monthKey: activeMonthKey,
          createdAt: now,
        };
        return {
          ...prev,
          wealthAccounts: nextAccounts,
          wealthSnapshots: syncSnapshot(prev.wealthSnapshots, nextAccounts, activeMonthKey),
          wealthLogs: [log, ...prev.wealthLogs],
        };
      });
      showToast('Account balance updated & logged.', 'success');
    },
    [activeMonthKey, showToast]
  );

  const realizeMonthlyAllocation = useCallback(
    (
      monthKey: string,
      investAccountId: string,
      savingsAccountId: string,
      investAmount: number,
      savingsAmount: number
    ) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const logs = [...prev.wealthLogs];
        const nextAccounts = prev.wealthAccounts.map((acc) => {
          let add = 0;
          const parts: string[] = [];
          if (acc.id === investAccountId && investAmount > 0) {
            add += investAmount;
            parts.push('investment allocation');
          }
          if (acc.id === savingsAccountId && savingsAmount > 0) {
            add += savingsAmount;
            parts.push('savings transfer');
          }
          if (add === 0) return acc;
          const updated = { ...acc, balance: acc.balance + add, updatedAt: now };
          logs.unshift({
            id: generateId('wlog-real'),
            accountId: acc.id,
            accountName: acc.name,
            previousBalance: acc.balance,
            newBalance: updated.balance,
            delta: add,
            reason: `Realized ${monthKey} (${parts.join(' + ')})`,
            monthKey,
            createdAt: now,
          });
          return updated;
        });

        const nextRealized = [
          {
            monthKey,
            investAmount,
            savingsAmount,
            investAccountId,
            savingsAccountId,
            realizedAt: now,
          },
          ...prev.realizedMonths.filter((r) => r.monthKey !== monthKey),
        ];

        return {
          ...prev,
          wealthAccounts: nextAccounts,
          wealthSnapshots: syncSnapshot(prev.wealthSnapshots, nextAccounts, monthKey),
          wealthLogs: logs,
          realizedMonths: nextRealized,
        };
      });
      showToast(`Realized ${monthKey} surplus allocation to Net Worth!`, 'success');
    },
    [showToast]
  );

  // --- Data Management Actions ---
  const importFullState = useCallback(
    (nextState: MonetraState) => {
      setState(nextState);
      showToast('Backup JSON imported successfully.', 'success');
    },
    [showToast]
  );

  const importCSVEntries = useCallback(
    (incomesToAdd: Income[], expensesToAdd: Expense[]) => {
      setState((prev) => ({
        ...prev,
        incomes: [...incomesToAdd, ...prev.incomes],
        expenses: [...expensesToAdd, ...prev.expenses],
      }));
      showToast(
        `Imported ${incomesToAdd.length} income & ${expensesToAdd.length} expense entries.`,
        'success'
      );
    },
    [showToast]
  );

  const loadDemoData = useCallback(() => {
    setState(createSeedState());
    setActiveMonthKey('2026-12');
    setSelectedDay(12);
    showToast('Realistic demo dataset loaded.', 'success');
  }, [showToast]);

  const resetToEmpty = useCallback(() => {
    localStorageAdapter.clear();
    setState(createEmptyState());
    setSelectedDay(null);
    showToast('All data cleared. Fresh ledger ready.', 'info');
  }, [showToast]);

  const value: FinanceContextValue = {
    state,
    activeMonthKey,
    setActiveMonthKey,
    activeTab,
    setActiveTab,
    theme,
    toggleTheme,
    sidebarCollapsed,
    setSidebarCollapsed,
    selectedDay,
    setSelectedDay,
    globalSearch,
    setGlobalSearch,
    quickAdd,
    openQuickAdd,
    closeQuickAdd,
    settingsOpen,
    setSettingsOpen,
    categoryManagerOpen,
    setCategoryManagerOpen,
    toasts,
    dismissToast,
    showToast,
    addIncome,
    updateIncome,
    deleteIncome,
    carryRecurringIncome,
    pendingRecurringCarryTotal,
    addExpense,
    updateExpense,
    deleteExpense,
    addCategory,
    updateCategory,
    toggleArchiveCategory,
    updateAllocationRule,
    addWealthAccount,
    updateWealthAccount,
    deleteWealthAccount,
    updateAccountBalance,
    realizeMonthlyAllocation,
    importFullState,
    importCSVEntries,
    loadDemoData,
    resetToEmpty,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
};

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used inside FinanceProvider');
  return ctx;
}
