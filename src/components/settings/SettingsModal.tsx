import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Database,
  Download,
  FileSpreadsheet,
  Moon,
  RotateCcw,
  Sun,
  Tag,
  Upload,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import {
  exportStateToJSON,
  exportTransactionsToCSV,
  parseImportedCSV,
  parseImportedJSON,
  type CSVImportPreview,
} from '../../utils/importExport';
import { formatMonthLabel } from '../../utils/format';
import { Modal } from '../common/Modal';

export const SettingsModal: React.FC = () => {
  const {
    state,
    activeMonthKey,
    settingsOpen,
    setSettingsOpen,
    setCategoryManagerOpen,
    theme,
    toggleTheme,
    importFullState,
    importCSVEntries,
    loadDemoData,
    resetToEmpty,
    showToast,
  } = useFinance();

  const jsonInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const [csvPreview, setCsvPreview] = useState<CSVImportPreview | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleJSONFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseImportedJSON(String(reader.result ?? ''));
      if (result.error || !result.state) {
        showToast(result.error ?? 'Invalid JSON file.', 'error');
        return;
      }
      importFullState(result.state);
      setSettingsOpen(false);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCSVFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const preview = parseImportedCSV(String(reader.result ?? ''), state.categories, activeMonthKey);
      setCsvPreview(preview);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmCSVImport = () => {
    if (!csvPreview) return;
    importCSVEntries(csvPreview.incomesToAdd, csvPreview.expensesToAdd);
    setCsvPreview(null);
    setSettingsOpen(false);
  };

  return (
    <Modal
      open={settingsOpen}
      onClose={() => {
        setCsvPreview(null);
        setConfirmReset(false);
        setSettingsOpen(false);
      }}
      title="Settings & Data"
      subtitle="Appearance, backups, Google Sheets CSV migration & workspace reset"
      maxWidthClass="md:max-w-xl"
    >
      <div className="space-y-5">
        {/* Theme & Categories */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">Preferences</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex min-h-[48px] items-center justify-between rounded-xl border border-line bg-subtle px-4 py-3 text-left hover:bg-hover transition-colors"
            >
              <div>
                <span className="block text-sm font-semibold text-ink">Appearance</span>
                <span className="block text-xs text-ink-muted">
                  {theme === 'dark' ? 'Dark Mode active' : 'Light Mode active'}
                </span>
              </div>
              {theme === 'dark' ? (
                <Sun className="h-5 w-5 text-warning" />
              ) : (
                <Moon className="h-5 w-5 text-ink-secondary" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                setCategoryManagerOpen(true);
              }}
              className="flex min-h-[48px] items-center justify-between rounded-xl border border-line bg-subtle px-4 py-3 text-left hover:bg-hover transition-colors"
            >
              <div>
                <span className="block text-sm font-semibold text-ink">Categories</span>
                <span className="block text-xs text-ink-muted">
                  {state.categories.filter((c) => !c.isArchived).length} active
                </span>
              </div>
              <Tag className="h-5 w-5 text-ochre" />
            </button>
          </div>
        </section>

        {/* Export / Backup */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Export &amp; Backup
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                exportStateToJSON(state);
                showToast('Full JSON backup downloaded.', 'success');
              }}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink hover:bg-hover"
            >
              <Download className="h-4 w-4 text-income" />
              Export Backup (JSON)
            </button>
            <button
              type="button"
              onClick={() => {
                exportTransactionsToCSV(state.incomes, state.expenses, state.categories);
                showToast('Transactions CSV downloaded.', 'success');
              }}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink hover:bg-hover"
            >
              <FileSpreadsheet className="h-4 w-4 text-wealth" />
              Export Ledger (CSV)
            </button>
          </div>
        </section>

        {/* Import JSON & CSV */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Import Historical Data
          </h3>
          <p className="text-xs text-ink-secondary leading-relaxed">
            Restore a Monetra JSON backup, or import a CSV exported from Google Sheets (supports
            both standard <code className="font-mono text-[11px]">date,type,category,amount</code>{' '}
            tables and monthly <code className="font-mono text-[11px]">Day,Daily Meals,Jajanan...</code>{' '}
            matrices into <span className="font-semibold">{formatMonthLabel(activeMonthKey)}</span>).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-subtle px-4 py-2.5 text-sm font-semibold text-ink hover:bg-hover"
            >
              <Upload className="h-4 w-4 text-ochre" />
              Import JSON
            </button>
            <button
              type="button"
              onClick={() => csvInputRef.current?.click()}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong bg-subtle px-4 py-2.5 text-sm font-semibold text-ink hover:bg-hover"
            >
              <FileSpreadsheet className="h-4 w-4 text-ochre" />
              Import CSV / Sheet
            </button>
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleJSONFile}
            />
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleCSVFile}
            />
          </div>

          {csvPreview && (
            <div className="rounded-xl border border-income/30 bg-income-soft/40 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-ink">
                  Preview ({csvPreview.format === 'matrix' ? 'Google Sheets Matrix' : 'Tabular CSV'})
                </span>
                <span className="font-mono text-xs text-income font-bold">
                  +{csvPreview.incomesToAdd.length} inc · +{csvPreview.expensesToAdd.length} exp
                </span>
              </div>
              {csvPreview.warnings.length > 0 && (
                <ul className="text-[11px] text-warning space-y-0.5 max-h-20 overflow-y-auto">
                  {csvPreview.warnings.map((w, idx) => (
                    <li key={idx}>• {w}</li>
                  ))}
                </ul>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCsvPreview(null)}
                  className="rounded-lg border border-line bg-card px-3 py-1.5 text-xs font-semibold text-ink-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    csvPreview.incomesToAdd.length === 0 && csvPreview.expensesToAdd.length === 0
                  }
                  onClick={confirmCSVImport}
                  className="rounded-lg bg-income px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                >
                  Confirm Import
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Demo & Reset */}
        <section className="space-y-2.5 pt-3 border-t border-line">
          <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Workspace Data
          </h3>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                loadDemoData();
                setSettingsOpen(false);
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-line bg-card px-4 text-xs font-semibold text-ink hover:bg-hover"
            >
              <Database className="h-4 w-4 text-wealth" />
              Reload Demo Data
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-expense/30 bg-expense-soft/60 px-4 text-xs font-bold text-expense hover:bg-expense-soft"
              >
                <RotateCcw className="h-4 w-4" />
                Reset / Start Fresh
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-expense bg-expense-soft px-3 py-2 w-full">
                <AlertTriangle className="h-4 w-4 text-expense shrink-0" />
                <span className="text-xs font-semibold text-expense flex-1">
                  Erase all saved transactions &amp; accounts?
                </span>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg bg-card px-2.5 py-1 text-xs font-semibold text-ink"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetToEmpty();
                    setConfirmReset(false);
                    setSettingsOpen(false);
                  }}
                  className="rounded-lg bg-expense px-2.5 py-1 text-xs font-bold text-white"
                >
                  Yes, Reset
                </button>
              </div>
            )}
          </div>
          <p className="text-[11px] text-ink-muted">
            Current storage: local browser persistence ({state.incomes.length} incomes,{' '}
            {state.expenses.length} expenses, {state.wealthAccounts.length} wealth accounts).
          </p>
        </section>
      </div>
    </Modal>
  );
};
