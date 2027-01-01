import React from 'react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { CategoryManagerModal } from './components/budget/CategoryManagerModal';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { Sidebar } from './components/layout/Sidebar';
import { ToastContainer } from './components/layout/ToastContainer';
import { TopBar } from './components/layout/TopBar';
import { SettingsModal } from './components/settings/SettingsModal';
import { QuickTransactionModal } from './components/transactions/QuickTransactionModal';
import { AnalyticsView } from './views/AnalyticsView';
import { BudgetView } from './views/BudgetView';
import { DashboardView } from './views/DashboardView';
import { TransactionsView } from './views/TransactionsView';
import { WealthView } from './views/WealthView';

const MonetraShell: React.FC = () => {
  const { activeTab } = useFinance();

  const renderView = () => {
    switch (activeTab) {
      case 'transactions':
        return <TransactionsView />;
      case 'budget':
        return <BudgetView />;
      case 'wealth':
        return <WealthView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'dashboard':
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen flex bg-canvas text-ink">
      <Sidebar />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar />

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 pb-28 lg:pb-10 min-w-0">
          {renderView()}
        </main>
      </div>

      <MobileBottomNav />
      <QuickTransactionModal />
      <CategoryManagerModal />
      <SettingsModal />
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <FinanceProvider>
      <MonetraShell />
    </FinanceProvider>
  );
}

export default App;
