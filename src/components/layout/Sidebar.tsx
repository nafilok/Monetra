import React from 'react';
import {
  BarChart3,
  BookOpen,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  Plus,
  ReceiptText,
  Settings,
  Sun,
  Wallet,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import type { NavTab } from '../../types/finance';
import { CloudStatusBadge } from '../auth/CloudStatusBadge';

export const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', shortLabel: 'Ledger', icon: ReceiptText },
  { id: 'budget', label: 'Budget', shortLabel: 'Budget', icon: PiggyBank },
  { id: 'wealth', label: 'Wealth', shortLabel: 'Wealth', icon: Wallet },
  { id: 'analytics', label: 'Analytics', shortLabel: 'Analytics', icon: BarChart3 },
];

export const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    sidebarCollapsed,
    setSidebarCollapsed,
    openQuickAdd,
    theme,
    toggleTheme,
    setSettingsOpen,
  } = useFinance();

  return (
    <aside
      className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen border-r border-line bg-card transition-[width] duration-200 ease-out ${
        sidebarCollapsed ? 'w-[76px]' : 'w-[252px]'
      }`}
    >
      {/* Brand header */}
      <div className="flex h-[72px] shrink-0 items-center justify-between gap-2 px-4 border-b border-line">
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className="flex items-center gap-2.5 min-w-0 text-left"
        >
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl hero-income-gradient text-white shadow-sm">
            <BookOpen className="h-5 w-5" />
          </span>
          {!sidebarCollapsed && (
            <div className="min-w-0">
              <span className="block font-headline text-lg font-bold tracking-tight text-ink leading-tight">
                Monetra
              </span>
              <span className="block text-[11px] font-medium text-ink-muted truncate">
                Personal Finance Journal
              </span>
            </div>
          )}
        </button>
      </div>

      {/* Quick Log CTA */}
      <div className="px-3 pt-4 pb-2">
        <button
          type="button"
          onClick={() => openQuickAdd({ mode: 'expense' })}
          title="Log Transaction (Shortcut: N)"
          className={`w-full inline-flex items-center justify-center gap-2 rounded-xl bg-espresso text-on-espresso font-semibold text-sm hover:opacity-90 transition-opacity shadow-sm ${
            sidebarCollapsed ? 'h-11 px-0' : 'h-11 px-3.5 justify-between'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Plus className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Log Transaction</span>}
          </span>
          {!sidebarCollapsed && (
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-bold">
              N
            </kbd>
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary navigation" className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              title={sidebarCollapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                active
                  ? 'bg-income-soft text-income'
                  : 'text-ink-secondary hover:bg-hover hover:text-ink'
              } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-income' : ''}`} />
              {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Bottom utilities */}
      <div className="px-3 py-3 border-t border-line space-y-1">
        <div className={`px-1 pb-1.5 flex ${sidebarCollapsed ? 'justify-center' : ''}`}>
          <CloudStatusBadge compact={sidebarCollapsed} className={sidebarCollapsed ? 'px-1.5' : 'w-full justify-center py-1.5'} />
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-secondary hover:bg-hover hover:text-ink transition-colors ${
            sidebarCollapsed ? 'justify-center px-0' : ''
          }`}
        >
          {theme === 'dark' ? (
            <Sun className="h-[18px] w-[18px] shrink-0 text-warning" />
          ) : (
            <Moon className="h-[18px] w-[18px] shrink-0" />
          )}
          {!sidebarCollapsed && <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>}
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title="Settings & Data"
          className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-secondary hover:bg-hover hover:text-ink transition-colors ${
            sidebarCollapsed ? 'justify-center px-0' : ''
          }`}
        >
          <Settings className="h-[18px] w-[18px] shrink-0" />
          {!sidebarCollapsed && <span>Settings &amp; Data</span>}
        </button>

        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-ink-muted hover:bg-hover hover:text-ink transition-colors ${
            sidebarCollapsed ? 'justify-center px-0' : ''
          }`}
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4 shrink-0" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4 shrink-0" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
