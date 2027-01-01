import React from 'react';
import { BookOpen, Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { AuthScreen } from './components/auth/AuthScreen';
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

const AuthGate: React.FC = () => {
  const { isConfigured, user, loading, guestBypass } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center gap-3 px-4">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl hero-income-gradient text-white shadow-sm">
          <BookOpen className="h-6 w-6" />
        </div>
        <div className="flex items-center gap-2 text-sm font-semibold text-ink-secondary">
          <Loader2 className="h-4 w-4 animate-spin text-income" />
          Loading Monetra...
        </div>
      </div>
    );
  }

  if (isConfigured && !user && !guestBypass) {
    return <AuthScreen />;
  }

  return (
    <FinanceProvider>
      <MonetraShell />
    </FinanceProvider>
  );
};

export function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}

export default App;
