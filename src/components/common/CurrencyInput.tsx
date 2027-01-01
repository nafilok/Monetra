import React from 'react';
import { formatIDR, formatRupiahInput, parseRupiahInput } from '../../utils/format';

interface CurrencyInputProps {
  value: number;
  onChange: (value: number) => void;
  id?: string;
  placeholder?: string;
  autoFocus?: boolean;
  error?: string;
  showQuickChips?: boolean;
  className?: string;
}

const QUICK_AMOUNTS = [10000, 25000, 50000, 100000];

export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  value,
  onChange,
  id,
  placeholder = '15.000',
  autoFocus = false,
  error,
  showQuickChips = false,
  className = '',
}) => {
  const display = value > 0 ? formatRupiahInput(String(value)) : '';

  return (
    <div className={className}>
      <div
        className={`flex items-center rounded-lg border bg-subtle transition-colors ${
          error
            ? 'border-expense focus-within:ring-2 focus-within:ring-expense/25'
            : 'border-line focus-within:border-espresso focus-within:ring-2 focus-within:ring-espresso/15'
        }`}
      >
        <span className="pl-3.5 pr-2 font-mono text-sm font-bold text-ink-secondary select-none">
          Rp
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoFocus={autoFocus}
          value={display}
          placeholder={placeholder}
          onChange={(e) => {
            const parsed = parseRupiahInput(e.target.value);
            onChange(parsed);
          }}
          className="w-full bg-transparent py-2.5 pr-3.5 font-mono text-base font-bold text-ink placeholder:text-ink-muted/60 focus:outline-none tabular-nums"
        />
      </div>

      {showQuickChips && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {QUICK_AMOUNTS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => onChange(value + amt)}
              className="rounded-full border border-line bg-card px-2.5 py-1 font-mono text-xs font-medium text-ink-secondary hover:bg-hover hover:text-ink transition-colors tabular-nums"
            >
              +{formatIDR(amt, { compact: true, symbol: false })}
            </button>
          ))}
          {value > 0 && (
            <button
              type="button"
              onClick={() => onChange(0)}
              className="rounded-full px-2 py-1 text-xs font-medium text-ink-muted hover:text-expense transition-colors"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {error && <p className="mt-1.5 text-xs font-medium text-expense">{error}</p>}
    </div>
  );
};
