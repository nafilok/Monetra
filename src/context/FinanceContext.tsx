import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createEmptyState, createSeedState } from '../data/seedData';
import {
  localStorageAdapter,
  loadStoredTheme,
  saveStoredTheme,
} from '../storage/storageAdapter';
import {
  deleteCloudExpense,
  deleteCloudIncome,
  deleteCloudWealthAccount,
  insertWealthLog,
  loadCloudState,
  replaceCloudState,
  upsertCategory,
  upsertExpense,
  upsertExpensesBulk,
  upsertIncome,
  upsertIncomesBulk,
  upsertRealizedMonth,
  upsertSettings,
  upsertWealthAccount,
  upsertWealthSnapshot,
} from '../storage/supabaseSync';
import type {
  AllocationRule,
  Category,
  Expense,
  Income,
  MonetraState,
  NavTab,
  RealizedMonthRecord,
  ToastMessage,
  WealthAccount,
  WealthBalanceLog,
  WealthSnapshot,
} from '../types/finance';
import { generateId, formatIDR, formatMonthLabel, formatShortDate, getMonthKeyFromDate, shiftMonth } from '../utils/format';
import { useAuth } from './AuthContext';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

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

  // Cloud sync status
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  syncError: string | null;
  cloudHydrated: boolean;
  hasLocalGuestData: boolean;
  syncNow: () => Promise<void>;
  pushLocalToCloud: () => Promise<void>;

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
  setMonthlyBudgetForMonth: (monthKey: string, amount?: number) => void;
  setCategoryBudgetForMonth: (monthKey: string, categoryId: string, amount?: number) => void;
  resetMonthCategoryBudgets: (monthKey: string) => void;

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

function computeSnapshot(accounts: WealthAccount[], monthKey: string): WealthSnapshot {
  let totalAssets = 0;
  let totalLiabilities = 0;
  for (const a of accounts) {
    if (a.group === 'liability') totalLiabilities += a.balance;
    else totalAssets += a.balance;
  }
  return {
    monthKey,
    totalAssets,
    totalLiabilities,
    netWorth: totalAssets - totalLiabilities,
  };
}

function syncSnapshot(
  snapshots: WealthSnapshot[],
  accounts: WealthAccount[],
  monthKey: string
): WealthSnapshot[] {
  const snap = computeSnapshot(accounts, monthKey);
  const idx = snapshots.findIndex((s) => s.monthKey === monthKey);
  if (idx >= 0) {
    const next = [...snapshots];
    next[idx] = snap;
    return next.sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }
  return [...snapshots, snap].sort((a, b) => a.monthKey.localeCompare(b.monthKey));
}

function getCurrentCalendarMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function pickInitialMonthKey(data: MonetraState): string {
  const months = [
    ...data.incomes.map((i) => i.monthKey),
    ...data.expenses.map((e) => e.monthKey),
  ].sort();
  if (months.length > 0) return months[months.length - 1];
  return getCurrentCalendarMonthKey();
}

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userId = user?.id;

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

  const [syncStatus, setSyncStatus] = useState<SyncStatus>(userId ? 'syncing' : 'local');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [cloudHydrated, setCloudHydrated] = useState<boolean>(!userId);
  const lastPullRef = useRef<number>(0);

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

  // Persist to localStorage under guest key or per-user cloud cache key
  useEffect(() => {
    if (userId && !cloudHydrated) return;
    localStorageAdapter.save(state, userId);
  }, [state, userId, cloudHydrated]);

  // Apply theme class & sync browser/PWA status bar theme-color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#161311' : '#0D4A34');
    }
    saveStoredTheme(theme);
  }, [theme]);

  // Helper to run Supabase mutations in the background after optimistic state update
  const runCloudTask = useCallback(
    (task: (uid: string) => Promise<void>) => {
      if (!userId) return;
      setSyncStatus('syncing');
      setSyncError(null);
      task(userId)
        .then(() => {
          setSyncStatus('synced');
          setLastSyncedAt(new Date().toISOString());
        })
        .catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : 'Cloud sync failed.';
          setSyncStatus('error');
          setSyncError(msg);
          showToast(`Sync issue: ${msg}`, 'warning');
        });
    },
    [userId, showToast]
  );

  // Hydrate cloud state when user logs in; fall back to local guest state on sign-out
  const pullCloudState = useCallback(
    async (uid: string, initialHydration = false): Promise<boolean> => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const { state: cloudData, isFreshCloudAccount } = await loadCloudState(uid);
        setState(cloudData);
        localStorageAdapter.save(cloudData, uid);
        setCloudHydrated(true);
        setSyncStatus('synced');
        const now = new Date().toISOString();
        setLastSyncedAt(now);
        lastPullRef.current = Date.now();

        if (initialHydration) {
          setActiveMonthKey(pickInitialMonthKey(cloudData));
          setSelectedDay(null);
          if (isFreshCloudAccount) {
            showToast('Cloud account ready! Start logging or import your Google Sheets CSV.', 'info');
          }
        }
        return true;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Unable to load cloud data.';
        setSyncStatus('error');
        setSyncError(msg);
        setCloudHydrated(true);
        showToast(`Cloud load error: ${msg}`, 'warning');
        return false;
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (!userId) {
      setSyncStatus('local');
      setSyncError(null);
      setCloudHydrated(true);
      const guestState = localStorageAdapter.load() ?? createSeedState();
      setState(guestState);
      setActiveMonthKey(pickInitialMonthKey(guestState));
      return;
    }

    // Instant paint from per-user cache if present
    const cached = localStorageAdapter.load(userId);
    if (cached) {
      setState(cached);
      setActiveMonthKey(pickInitialMonthKey(cached));
      setCloudHydrated(true);
    } else {
      setCloudHydrated(false);
    }

    void pullCloudState(userId, true);
  }, [userId, pullCloudState]);

  // Re-pull latest cloud state on tab focus/visibility return (throttled to 20s)
  useEffect(() => {
    if (!userId) return;
    const onFocus = () => {
      if (Date.now() - lastPullRef.current < 20_000) return;
      void pullCloudState(userId, false);
    };
    window.addEventListener('focus', onFocus);
    const onVis = () => {
      if (document.visibilityState === 'visible') onFocus();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [userId, pullCloudState]);

  const syncNow = useCallback(async () => {
    if (!userId) return;
    const ok = await pullCloudState(userId, false);
    if (ok) {
      showToast('Cloud data refreshed.', 'success');
    }
  }, [userId, pullCloudState, showToast]);

  const hasLocalGuestData = useMemo(() => {
    if (!userId) return false;
    const guest = localStorageAdapter.load();
    if (!guest) return false;
    return guest.incomes.length > 0 || guest.expenses.length > 0 || guest.wealthAccounts.length > 0;
  }, [userId, state]);

  const pushLocalToCloud = useCallback(async () => {
    if (!userId) return;
    const guest = localStorageAdapter.load();
    if (!guest) {
      showToast('No local guest data found to upload.', 'info');
      return;
    }
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      await replaceCloudState(userId, guest);
      setState(guest);
      localStorageAdapter.save(guest, userId);
      setActiveMonthKey(pickInitialMonthKey(guest));
      setSyncStatus('synced');
      setLastSyncedAt(new Date().toISOString());
      showToast('Local data uploaded to your Supabase cloud account!', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed.';
      setSyncStatus('error');
      setSyncError(msg);
      showToast(`Upload failed: ${msg}`, 'error');
    }
  }, [userId, showToast]);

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

  // Handle PWA Home-Screen shortcut: /?action=quick-log
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('action') === 'quick-log') {
      openQuickAdd({ mode: 'expense' });
      params.delete('action');
      const qs = params.toString();
      const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, [openQuickAdd]);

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
      runCloudTask((uid) => upsertIncome(uid, item));
      showToast(`Income "${item.source}" saved.`, 'success');
    },
    [showToast, runCloudTask]
  );

  const updateIncome = useCallback(
    (id: string, data: Partial<Omit<Income, 'id' | 'createdAt'>>) => {
      const existing = stateRef.current.incomes.find((i) => i.id === id);
      if (!existing) return;
      const nextDate = data.date ?? existing.date;
      const updated: Income = {
        ...existing,
        ...data,
        monthKey: getMonthKeyFromDate(nextDate),
      };
      setState((prev) => ({
        ...prev,
        incomes: prev.incomes.map((item) => (item.id === id ? updated : item)),
      }));
      runCloudTask((uid) => upsertIncome(uid, updated));
      showToast('Income entry updated.', 'success');
    },
    [showToast, runCloudTask]
  );

  const deleteIncome = useCallback(
    (id: string) => {
      const removed = stateRef.current.incomes.find((i) => i.id === id);
      if (!removed) return;
      setState((prev) => ({ ...prev, incomes: prev.incomes.filter((i) => i.id !== id) }));
      runCloudTask((uid) => deleteCloudIncome(uid, id));
      showToast(`Deleted income "${removed.source}".`, 'info', {
        undoLabel: 'Undo',
        onUndo: () => {
          setState((prev) => ({
            ...prev,
            incomes: prev.incomes.some((i) => i.id === removed.id)
              ? prev.incomes
              : [removed, ...prev.incomes],
          }));
          runCloudTask((uid) => upsertIncome(uid, removed));
          showToast('Income restored.', 'success');
        },
      });
    },
    [showToast, runCloudTask]
  );

  const carryRecurringIncome = useCallback(
    (targetMonthKey: string): number => {
      const prevKey = shiftMonth(targetMonthKey, -1);
      const templates = stateRef.current.incomes.filter(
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
      const nextCarried = stateRef.current.autoCarriedMonths.includes(targetMonthKey)
        ? stateRef.current.autoCarriedMonths
        : [...stateRef.current.autoCarriedMonths, targetMonthKey];
      setState((prev) => ({
        ...prev,
        incomes: [...copies, ...prev.incomes],
        autoCarriedMonths: nextCarried,
      }));
      runCloudTask(async (uid) => {
        await Promise.all([
          upsertIncomesBulk(uid, copies),
          upsertSettings(uid, stateRef.current.allocationRule, nextCarried),
        ]);
      });
      showToast(`Carried ${copies.length} recurring fixed income entry to ${targetMonthKey}.`, 'success');
      return copies.length;
    },
    [showToast, runCloudTask]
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
      runCloudTask((uid) => upsertExpense(uid, item));
      const suffix = item.note ? `: ${item.note}` : '';
      showToast(
        item.monthKey !== activeMonthKey
          ? `Expense logged for ${formatShortDate(item.date)}${suffix}.`
          : `Expense logged${suffix}.`,
        'success'
      );
    },
    [activeMonthKey, showToast, runCloudTask]
  );

  const updateExpense = useCallback(
    (id: string, data: Partial<Omit<Expense, 'id' | 'createdAt'>>) => {
      const existing = stateRef.current.expenses.find((e) => e.id === id);
      if (!existing) return;
      const nextDate = data.date ?? existing.date;
      const updated: Expense = {
        ...existing,
        ...data,
        monthKey: getMonthKeyFromDate(nextDate),
      };
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((item) => (item.id === id ? updated : item)),
      }));
      runCloudTask((uid) => upsertExpense(uid, updated));
      showToast('Expense updated.', 'success');
    },
    [showToast, runCloudTask]
  );

  const deleteExpense = useCallback(
    (id: string) => {
      const removed = stateRef.current.expenses.find((e) => e.id === id);
      if (!removed) return;
      setState((prev) => ({ ...prev, expenses: prev.expenses.filter((e) => e.id !== id) }));
      runCloudTask((uid) => deleteCloudExpense(uid, id));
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
            runCloudTask((uid) => upsertExpense(uid, removed));
            showToast('Expense restored.', 'success');
          },
        }
      );
    },
    [showToast, runCloudTask]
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
      const sortOrder = stateRef.current.categories.length;
      setState((prev) => ({ ...prev, categories: [...prev.categories, cat] }));
      runCloudTask((uid) => upsertCategory(uid, cat, sortOrder));
      showToast(`Category "${cat.name}" created.`, 'success');
    },
    [showToast, runCloudTask]
  );

  const updateCategory = useCallback(
    (id: string, data: Partial<Omit<Category, 'id'>>) => {
      const idx = stateRef.current.categories.findIndex((c) => c.id === id);
      if (idx < 0) return;
      const updated: Category = { ...stateRef.current.categories[idx], ...data };
      setState((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === id ? updated : c)),
      }));
      runCloudTask((uid) => upsertCategory(uid, updated, idx));
      showToast('Category updated.', 'success');
    },
    [showToast, runCloudTask]
  );

  const toggleArchiveCategory = useCallback(
    (id: string) => {
      const idx = stateRef.current.categories.findIndex((c) => c.id === id);
      if (idx < 0) return;
      const target = stateRef.current.categories[idx];
      const updated: Category = { ...target, isArchived: !target.isArchived };
      setState((prev) => ({
        ...prev,
        categories: prev.categories.map((c) => (c.id === id ? updated : c)),
      }));
      runCloudTask((uid) => upsertCategory(uid, updated, idx));
      showToast(
        updated.isArchived ? `"${target.name}" archived.` : `"${target.name}" restored.`,
        'info'
      );
    },
    [showToast, runCloudTask]
  );

  // --- Allocation Rule Actions ---
  const updateAllocationRule = useCallback(
    (patch: Partial<AllocationRule>) => {
      const nextRule: AllocationRule = { ...stateRef.current.allocationRule, ...patch };
      const carried = stateRef.current.autoCarriedMonths;
      setState((prev) => ({ ...prev, allocationRule: nextRule }));
      runCloudTask((uid) => upsertSettings(uid, nextRule, carried));
    },
    [runCloudTask]
  );

  const setMonthlyBudgetForMonth = useCallback(
    (monthKey: string, amount?: number) => {
      const nextCaps = { ...(stateRef.current.allocationRule.monthlyBudgetCaps ?? {}) };
      if (amount && amount > 0) {
        nextCaps[monthKey] = Math.round(amount);
        updateAllocationRule({ monthlyBudgetCaps: nextCaps });
        showToast(
          `Budget for ${formatMonthLabel(monthKey)} set to ${formatIDR(amount)}.`,
          'success'
        );
      } else {
        delete nextCaps[monthKey];
        updateAllocationRule({ monthlyBudgetCaps: nextCaps });
        showToast(`Reset ${formatMonthLabel(monthKey)} budget to default.`, 'info');
      }
    },
    [updateAllocationRule, showToast]
  );

  const setCategoryBudgetForMonth = useCallback(
    (monthKey: string, categoryId: string, amount?: number) => {
      const prevAll = stateRef.current.allocationRule.monthlyCategoryBudgets ?? {};
      const nextAll: Record<string, Record<string, number>> = { ...prevAll };
      const nextMonth: Record<string, number> = { ...(prevAll[monthKey] ?? {}) };
      const catName =
        stateRef.current.categories.find((c) => c.id === categoryId)?.name ?? 'Category';

      if (amount && amount > 0) {
        nextMonth[categoryId] = Math.round(amount);
        nextAll[monthKey] = nextMonth;
        updateAllocationRule({ monthlyCategoryBudgets: nextAll });
        showToast(
          `${catName} set to ${formatIDR(amount)} for ${formatMonthLabel(monthKey, true)}.`,
          'success'
        );
      } else {
        delete nextMonth[categoryId];
        if (Object.keys(nextMonth).length > 0) {
          nextAll[monthKey] = nextMonth;
        } else {
          delete nextAll[monthKey];
        }
        updateAllocationRule({ monthlyCategoryBudgets: nextAll });
        showToast(
          `${catName} reset to adaptive auto-balance for ${formatMonthLabel(monthKey, true)}.`,
          'info'
        );
      }
    },
    [updateAllocationRule, showToast]
  );

  const resetMonthCategoryBudgets = useCallback(
    (monthKey: string) => {
      const prevAll = stateRef.current.allocationRule.monthlyCategoryBudgets ?? {};
      if (!prevAll[monthKey]) return;
      const nextAll: Record<string, Record<string, number>> = { ...prevAll };
      delete nextAll[monthKey];
      updateAllocationRule({ monthlyCategoryBudgets: nextAll });
      showToast(
        `All category budgets for ${formatMonthLabel(monthKey)} reset to Auto.`,
        'info'
      );
    },
    [updateAllocationRule, showToast]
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
      const nextAccounts = [...stateRef.current.wealthAccounts, acc];
      const snap = computeSnapshot(nextAccounts, activeMonthKey);
      const log: WealthBalanceLog = {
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
      setState((prev) => ({
        ...prev,
        wealthAccounts: nextAccounts,
        wealthSnapshots: syncSnapshot(prev.wealthSnapshots, nextAccounts, activeMonthKey),
        wealthLogs: [log, ...prev.wealthLogs],
      }));
      runCloudTask(async (uid) => {
        await Promise.all([
          upsertWealthAccount(uid, acc),
          upsertWealthSnapshot(uid, snap),
          insertWealthLog(uid, log),
        ]);
      });
      showToast(`Account "${acc.name}" added.`, 'success');
    },
    [activeMonthKey, showToast, runCloudTask]
  );

  const updateWealthAccount = useCallback(
    (id: string, data: Partial<Omit<WealthAccount, 'id'>>) => {
      const existing = stateRef.current.wealthAccounts.find((a) => a.id === id);
      if (!existing) return;
      const now = new Date().toISOString();
      const updated: WealthAccount = { ...existing, ...data, updatedAt: now };
      const nextAccounts = stateRef.current.wealthAccounts.map((a) => (a.id === id ? updated : a));
      const snap = computeSnapshot(nextAccounts, activeMonthKey);
      setState((prev) => ({
        ...prev,
        wealthAccounts: nextAccounts,
        wealthSnapshots: syncSnapshot(prev.wealthSnapshots, nextAccounts, activeMonthKey),
      }));
      runCloudTask(async (uid) => {
        await Promise.all([
          upsertWealthAccount(uid, updated),
          upsertWealthSnapshot(uid, snap),
        ]);
      });
      showToast('Account updated.', 'success');
    },
    [activeMonthKey, showToast, runCloudTask]
  );

  const deleteWealthAccount = useCallback(
    (id: string) => {
      const removed = stateRef.current.wealthAccounts.find((a) => a.id === id);
      if (!removed) return;
      const nextAccounts = stateRef.current.wealthAccounts.filter((a) => a.id !== id);
      const snapAfterDelete = computeSnapshot(nextAccounts, activeMonthKey);
      setState((prev) => ({
        ...prev,
        wealthAccounts: nextAccounts,
        wealthSnapshots: syncSnapshot(prev.wealthSnapshots, nextAccounts, activeMonthKey),
      }));
      runCloudTask(async (uid) => {
        await Promise.all([
          deleteCloudWealthAccount(uid, id),
          upsertWealthSnapshot(uid, snapAfterDelete),
        ]);
      });
      showToast(`Deleted account "${removed.name}".`, 'info', {
        undoLabel: 'Undo',
        onUndo: () => {
          const restoredAccounts = stateRef.current.wealthAccounts.some((a) => a.id === removed.id)
            ? stateRef.current.wealthAccounts
            : [...stateRef.current.wealthAccounts, removed];
          const snapRestored = computeSnapshot(restoredAccounts, activeMonthKey);
          setState((prev) => ({
            ...prev,
            wealthAccounts: restoredAccounts,
            wealthSnapshots: syncSnapshot(prev.wealthSnapshots, restoredAccounts, activeMonthKey),
          }));
          runCloudTask(async (uid) => {
            await Promise.all([
              upsertWealthAccount(uid, removed),
              upsertWealthSnapshot(uid, snapRestored),
            ]);
          });
          showToast('Account restored.', 'success');
        },
      });
    },
    [activeMonthKey, showToast, runCloudTask]
  );

  const updateAccountBalance = useCallback(
    (accountId: string, newBalance: number, reason: string) => {
      const target = stateRef.current.wealthAccounts.find((a) => a.id === accountId);
      if (!target) return;
      const now = new Date().toISOString();
      const updated: WealthAccount = { ...target, balance: newBalance, updatedAt: now };
      const nextAccounts = stateRef.current.wealthAccounts.map((a) =>
        a.id === accountId ? updated : a
      );
      const snap = computeSnapshot(nextAccounts, activeMonthKey);
      const log: WealthBalanceLog = {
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
      setState((prev) => ({
        ...prev,
        wealthAccounts: nextAccounts,
        wealthSnapshots: syncSnapshot(prev.wealthSnapshots, nextAccounts, activeMonthKey),
        wealthLogs: [log, ...prev.wealthLogs],
      }));
      runCloudTask(async (uid) => {
        await Promise.all([
          upsertWealthAccount(uid, updated),
          upsertWealthSnapshot(uid, snap),
          insertWealthLog(uid, log),
        ]);
      });
      showToast('Account balance updated & logged.', 'success');
    },
    [activeMonthKey, showToast, runCloudTask]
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
      const createdLogs: WealthBalanceLog[] = [];
      const updatedAccounts: WealthAccount[] = [];
      const nextAccounts = stateRef.current.wealthAccounts.map((acc) => {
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
        updatedAccounts.push(updated);
        createdLogs.push({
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

      const realizedRecord: RealizedMonthRecord = {
        monthKey,
        investAmount,
        savingsAmount,
        investAccountId,
        savingsAccountId,
        realizedAt: now,
      };
      const snap = computeSnapshot(nextAccounts, monthKey);

      setState((prev) => ({
        ...prev,
        wealthAccounts: nextAccounts,
        wealthSnapshots: syncSnapshot(prev.wealthSnapshots, nextAccounts, monthKey),
        wealthLogs: [...createdLogs, ...prev.wealthLogs],
        realizedMonths: [
          realizedRecord,
          ...prev.realizedMonths.filter((r) => r.monthKey !== monthKey),
        ],
      }));

      runCloudTask(async (uid) => {
        await Promise.all([
          ...updatedAccounts.map((a) => upsertWealthAccount(uid, a)),
          ...createdLogs.map((l) => insertWealthLog(uid, l)),
          upsertWealthSnapshot(uid, snap),
          upsertRealizedMonth(uid, realizedRecord),
        ]);
      });

      showToast(`Realized ${monthKey} surplus allocation to Net Worth!`, 'success');
    },
    [showToast, runCloudTask]
  );

  // --- Data Management Actions ---
  const importFullState = useCallback(
    (nextState: MonetraState) => {
      setState(nextState);
      setActiveMonthKey(pickInitialMonthKey(nextState));
      runCloudTask((uid) => replaceCloudState(uid, nextState));
      showToast(
        `Imported ${nextState.incomes.length} incomes & ${nextState.expenses.length} expenses${
          userId ? ' — syncing to cloud...' : '.'
        }`,
        'success'
      );
    },
    [showToast, runCloudTask, userId]
  );

  const importCSVEntries = useCallback(
    (incomesToAdd: Income[], expensesToAdd: Expense[]) => {
      setState((prev) => ({
        ...prev,
        incomes: [...incomesToAdd, ...prev.incomes],
        expenses: [...expensesToAdd, ...prev.expenses],
      }));
      runCloudTask(async (uid) => {
        await Promise.all([
          upsertIncomesBulk(uid, incomesToAdd),
          upsertExpensesBulk(uid, expensesToAdd),
        ]);
      });
      showToast(
        `Imported ${incomesToAdd.length} income & ${expensesToAdd.length} expense entries.`,
        'success'
      );
    },
    [showToast, runCloudTask]
  );

  const loadDemoData = useCallback(() => {
    const demo = createSeedState();
    setState(demo);
    setActiveMonthKey('2026-12');
    setSelectedDay(12);
    runCloudTask((uid) => replaceCloudState(uid, demo));
    showToast('Realistic demo dataset loaded.', 'success');
  }, [showToast, runCloudTask]);

  const resetToEmpty = useCallback(() => {
    const empty = createEmptyState();
    localStorageAdapter.clear(userId);
    setState(empty);
    setSelectedDay(null);
    runCloudTask((uid) => replaceCloudState(uid, empty));
    showToast('All data cleared. Fresh ledger ready.', 'info');
  }, [userId, showToast, runCloudTask]);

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
    syncStatus,
    lastSyncedAt,
    syncError,
    cloudHydrated,
    hasLocalGuestData,
    syncNow,
    pushLocalToCloud,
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
    setMonthlyBudgetForMonth,
    setCategoryBudgetForMonth,
    resetMonthCategoryBudgets,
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
