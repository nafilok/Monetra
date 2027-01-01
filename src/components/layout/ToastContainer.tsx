import React from 'react';
import { AlertCircle, CheckCircle2, Info, RotateCcw, X } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useFinance();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-[82px] lg:bottom-6 inset-x-4 lg:inset-x-auto lg:right-6 z-50 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="h-4 w-4 text-income shrink-0" />,
          info: <Info className="h-4 w-4 text-wealth shrink-0" />,
          warning: <AlertCircle className="h-4 w-4 text-warning shrink-0" />,
          error: <AlertCircle className="h-4 w-4 text-expense shrink-0" />,
        };

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center justify-between gap-3 rounded-xl border border-line-strong bg-card px-3.5 py-2.5 shadow-lg text-sm text-ink lg:min-w-[300px] lg:max-w-[420px]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {iconMap[toast.type]}
              <span className="break-words leading-snug font-medium">{toast.message}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {toast.onUndo && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onUndo?.();
                    dismissToast(toast.id);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-ochre-soft px-2.5 py-1 text-xs font-bold text-ochre hover:opacity-85 transition-opacity"
                >
                  <RotateCcw className="h-3 w-3" />
                  {toast.undoLabel ?? 'Undo'}
                </button>
              )}
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-hover hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
