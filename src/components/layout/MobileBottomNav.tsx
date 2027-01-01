import React from 'react';
import { Plus } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { NAV_ITEMS } from './Sidebar';

export const MobileBottomNav: React.FC = () => {
  const { activeTab, setActiveTab, openQuickAdd } = useFinance();

  return (
    <>
      {/* Thumb-reachable Floating Action Button */}
      <button
        type="button"
        onClick={() => openQuickAdd({ mode: 'expense' })}
        aria-label="Quick add transaction"
        className="lg:hidden fixed right-4 bottom-[80px] z-30 inline-flex h-14 w-14 items-center justify-center rounded-full hero-income-gradient text-white shadow-fab active:scale-95 transition-transform"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 backdrop-blur-md safe-bottom"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center min-h-[56px] min-w-[44px] gap-1 px-1 transition-colors ${
                  active ? 'text-income' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center rounded-full px-3 py-1 transition-colors ${
                    active ? 'bg-income-soft' : ''
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="text-[10px] font-semibold leading-none truncate max-w-full">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
