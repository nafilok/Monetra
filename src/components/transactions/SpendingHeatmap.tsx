import React from 'react';
import type { DaySummary } from '../../utils/calculations';
import { formatIDR, getFirstWeekdayMondayIndex } from '../../utils/format';

interface SpendingHeatmapProps {
  monthKey: string;
  dailyTotals: DaySummary[];
  selectedDay: number | null;
  onSelectDay: (day: number) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const TIER_STYLES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-income-soft/75 border-income/30 text-income',
  1: 'bg-subtle border-line text-ink',
  2: 'bg-warning-soft/70 border-warning/30 text-ink',
  3: 'bg-ochre-soft border-ochre/35 text-ink',
  4: 'bg-expense-soft border-expense/45 text-expense',
};

export const SpendingHeatmap: React.FC<SpendingHeatmapProps> = ({
  monthKey,
  dailyTotals,
  selectedDay,
  onSelectDay,
}) => {
  const offset = getFirstWeekdayMondayIndex(monthKey);
  const blanks = Array.from({ length: offset }, (_, i) => i);

  return (
    <div className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-headline text-base font-bold text-ink">Spending Calendar Heatmap</h3>
          <p className="text-xs text-ink-muted">Tap any date to view or filter its entries</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-ink-secondary">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-income-soft border border-income/40" />
            No-Spend
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-warning-soft border border-warning/40" />
            Moderate
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-expense-soft border border-expense/45" />
            High
          </span>
        </div>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1.5 mb-1.5">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="text-center text-[10px] font-bold uppercase tracking-wider text-ink-muted py-1"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Calendar Cells */}
      <div className="grid grid-cols-7 gap-1.5">
        {blanks.map((i) => (
          <div key={`blank-${i}`} aria-hidden="true" />
        ))}

        {dailyTotals.map((d) => {
          const isSelected = selectedDay === d.day;
          return (
            <button
              key={d.date}
              type="button"
              onClick={() => onSelectDay(d.day)}
              title={`${d.date}: ${d.total === 0 ? 'No-Spend Day (Rp 0)' : formatIDR(d.total)}`}
              className={`flex min-h-[48px] sm:min-h-[60px] flex-col items-start justify-between rounded-xl border p-1.5 sm:p-2 text-left transition-all ${
                TIER_STYLES[d.tier]
              } ${
                isSelected
                  ? 'ring-2 ring-espresso ring-offset-1 ring-offset-card scale-[1.02]'
                  : 'hover:opacity-90'
              }`}
            >
              <span className="font-mono text-[11px] font-bold leading-none tabular-nums">
                {String(d.day).padStart(2, '0')}
              </span>
              {d.total === 0 ? (
                <span className="font-mono text-[9px] sm:text-[10px] font-bold leading-none">
                  Rp 0
                </span>
              ) : (
                <span className="font-mono text-[9px] sm:text-[10px] font-semibold leading-none truncate w-full tabular-nums">
                  {formatIDR(d.total, { compact: true, symbol: false })}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
