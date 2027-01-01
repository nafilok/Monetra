import React from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Moon,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatMonthLabel, shiftMonth } from '../../utils/format';
import { CloudStatusBadge } from '../auth/CloudStatusBadge';

export const TopBar: React.FC = () => {
  const {
    activeMonthKey,
    setActiveMonthKey,
    activeTab,
    setActiveTab,
    theme,
    toggleTheme,
    globalSearch,
    setGlobalSearch,
    setSettingsOpen,
  } = useFinance();

  const tabTitles: Record<string, { title: string; subtitle: string }> = {
    dashboard: { title: 'Dashboard', subtitle: 'Cashflow pulse & daily money journal' },
    transactions: { title: 'Transactions', subtitle: 'Daily ledger, notes & spending heatmap' },
    budget: { title: 'Budget & Allocation', subtitle: 'Monthly caps, safe-to-spend & surplus rules' },
    wealth: { title: 'Net Worth', subtitle: 'Assets, liabilities & monthly realizations' },
    analytics: { title: 'Analytics', subtitle: 'Daily, category & year-to-date insights' },
  };

  const current = tabTitles[activeTab] ?? tabTitles.dashboard;

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-card/90 backdrop-blur-md lg:h-[72px]">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:py-0">
        {/* Left: Mobile Brand / Desktop Page Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="lg:hidden inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hero-income-gradient text-white">
            <BookOpen className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h1 className="font-headline text-base sm:text-xl font-bold text-ink leading-tight truncate">
              {current.title === 'Budget & Allocation' ? (
                <>
                  <span className="sm:hidden">Budget</span>
                  <span className="hidden sm:inline">Budget &amp; Allocation</span>
                </>
              ) : (
                current.title
              )}
            </h1>
            <p className="hidden sm:block text-xs text-ink-muted truncate">{current.subtitle}</p>
          </div>
        </div>

        {/* Center/Right: Month Stepper + Search + Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Month switcher */}
          <div className="flex items-center rounded-xl border border-line bg-subtle px-0.5 sm:px-1 py-0.5">
            <button
              type="button"
              onClick={() => setActiveMonthKey(shiftMonth(activeMonthKey, -1))}
              aria-label="Previous month"
              className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-hover hover:text-ink transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-1 sm:px-2.5 font-headline text-[11px] sm:text-sm font-semibold text-ink whitespace-nowrap tabular-nums">
              <span className="sm:hidden">{formatMonthLabel(activeMonthKey, true)}</span>
              <span className="hidden sm:inline">{formatMonthLabel(activeMonthKey)}</span>
            </span>
            <button
              type="button"
              onClick={() => setActiveMonthKey(shiftMonth(activeMonthKey, 1))}
              aria-label="Next month"
              className="inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-hover hover:text-ink transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Desktop Quick Search */}
          <form
            className="hidden xl:flex relative items-center w-60"
            onSubmit={(e) => {
              e.preventDefault();
              if (activeTab !== 'transactions') setActiveTab('transactions');
            }}
          >
            <Search className="h-4 w-4 text-ink-muted absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                if (activeTab !== 'transactions' && e.target.value.trim().length > 0) {
                  setActiveTab('transactions');
                }
              }}
              placeholder="Search notes (e.g. Gojek)..."
              className="w-full rounded-xl border border-line bg-subtle pl-9 pr-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-espresso focus:outline-none focus:ring-2 focus:ring-espresso/15"
            />
          </form>

          {/* Cloud status pill on tablet (mobile uses Settings dot to preserve header width) */}
          <CloudStatusBadge compact className="hidden sm:inline-flex lg:hidden px-2" />

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-subtle text-ink-secondary hover:bg-hover hover:text-ink transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-warning" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* Settings button (mobile/tablet) */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open settings and data backup"
            className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-subtle text-ink-secondary hover:bg-hover hover:text-ink transition-colors"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
