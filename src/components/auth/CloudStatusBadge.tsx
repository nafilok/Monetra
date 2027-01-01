import React from 'react';
import { Cloud, CloudOff, Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFinance } from '../../context/FinanceContext';

interface CloudStatusBadgeProps {
  compact?: boolean;
  className?: string;
}

export const CloudStatusBadge: React.FC<CloudStatusBadgeProps> = ({
  compact = false,
  className = '',
}) => {
  const { user } = useAuth();
  const { syncStatus, setSettingsOpen, syncNow } = useFinance();

  const handleClick = () => {
    if (user && syncStatus === 'error') {
      void syncNow();
      return;
    }
    setSettingsOpen(true);
  };

  if (!user) {
    return (
      <button
        type="button"
        onClick={() => setSettingsOpen(true)}
        title="Local storage only — click to configure Supabase Cloud Sync"
        className={`inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle px-2.5 py-1 text-[11px] font-semibold text-ink-secondary hover:bg-hover hover:text-ink transition-colors ${className}`}
      >
        <CloudOff className="h-3.5 w-3.5 text-ink-muted shrink-0" />
        {!compact && <span className="truncate">Local Only</span>}
      </button>
    );
  }

  if (syncStatus === 'syncing') {
    return (
      <button
        type="button"
        onClick={handleClick}
        title="Syncing with Supabase..."
        className={`inline-flex items-center gap-1.5 rounded-full border border-wealth/30 bg-wealth-soft px-2.5 py-1 text-[11px] font-semibold text-wealth ${className}`}
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
        {!compact && <span className="truncate">Syncing...</span>}
      </button>
    );
  }

  if (syncStatus === 'error') {
    return (
      <button
        type="button"
        onClick={handleClick}
        title="Cloud sync issue — click to retry"
        className={`inline-flex items-center gap-1.5 rounded-full border border-expense/30 bg-expense-soft px-2.5 py-1 text-[11px] font-semibold text-expense hover:opacity-90 ${className}`}
      >
        <RefreshCw className="h-3.5 w-3.5 shrink-0" />
        {!compact && <span className="truncate">Retry Sync</span>}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      title="Synced with Supabase Cloud"
      className={`inline-flex items-center gap-1.5 rounded-full border border-income/30 bg-income-soft px-2.5 py-1 text-[11px] font-semibold text-income hover:opacity-90 ${className}`}
    >
      <Cloud className="h-3.5 w-3.5 shrink-0" />
      {!compact && <span className="truncate">Cloud Synced</span>}
    </button>
  );
};
