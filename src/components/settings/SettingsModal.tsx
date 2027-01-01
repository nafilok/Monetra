import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Cloud,
  CloudOff,
  CloudUpload,
  Copy,
  Database,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Moon,
  RefreshCw,
  RotateCcw,
  Share,
  Smartphone,
  Sun,
  Tag,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFinance } from '../../context/FinanceContext';
import { usePwaInstall } from '../../hooks/usePwaInstall';
import {
  exportStateToJSON,
  exportTransactionsToCSV,
  parseImportedCSV,
  parseImportedJSON,
  type CSVImportPreview,
} from '../../utils/importExport';
import { formatMonthLabel, formatTimestamp } from '../../utils/format';
import { Modal } from '../common/Modal';

const ENV_SNIPPET = `VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY`;

export const SettingsModal: React.FC = () => {
  const { isConfigured, user, setGuestBypass, updatePassword, signOut } = useAuth();
  const { canInstall, isInstalled, isIOS, promptInstall } = usePwaInstall();
  const {
    state,
    activeMonthKey,
    settingsOpen,
    setSettingsOpen,
    setCategoryManagerOpen,
    theme,
    toggleTheme,
    syncStatus,
    lastSyncedAt,
    syncError,
    hasLocalGuestData,
    syncNow,
    pushLocalToCloud,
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
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [confirmUploadLocal, setConfirmUploadLocal] = useState(false);
  const [showPwdForm, setShowPwdForm] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdError, setPwdError] = useState('');

  const handleSaveBackupPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    if (newPassword.length < 6) {
      setPwdError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError('Passwords do not match.');
      return;
    }
    setPwdSaving(true);
    const res = await updatePassword(newPassword);
    setPwdSaving(false);
    if (res.error) {
      setPwdError(res.error);
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    setShowPwdForm(false);
    showToast(
      'Backup password saved! You can now sign in with Email + Password on any device.',
      'success'
    );
  };

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(ENV_SNIPPET);
      setCopiedEnv(true);
      window.setTimeout(() => setCopiedEnv(false), 2000);
      showToast('Env template copied!', 'info');
    } catch {
      showToast('Copy failed — copy the snippet manually.', 'warning');
    }
  };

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
        setConfirmUploadLocal(false);
        setShowPwdForm(false);
        setPwdError('');
        setSettingsOpen(false);
      }}
      title="Settings & Data"
      subtitle="Cloud sync, Magic Link account, backups & Google Sheets CSV migration"
      maxWidthClass="md:max-w-xl"
    >
      <div className="space-y-5">
        {/* Cloud Sync & Account */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Cloud Sync &amp; Account
          </h3>

          {!isConfigured ? (
            <div className="rounded-xl border border-line bg-subtle p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-ink-secondary">
                  <CloudOff className="h-4 w-4" />
                </span>
                <div className="text-xs leading-relaxed">
                  <p className="font-bold text-ink">Running in Local Mode</p>
                  <p className="text-ink-secondary mt-0.5">
                    Connect your free Supabase project to enable Magic Link login and real-time sync
                    across phone &amp; laptop.
                  </p>
                </div>
              </div>

              <ol className="space-y-1.5 text-xs text-ink-secondary list-decimal list-inside pl-0.5">
                <li>
                  Run <code className="font-mono text-[11px] text-ink bg-card px-1.5 py-0.5 rounded border border-line">supabase/migrations/001_monetra_schema.sql</code> in Supabase SQL Editor.
                </li>
                <li>
                  Enable <strong>Email (Magic Link)</strong> &amp; add your app URL under{' '}
                  <em>Authentication → URL Configuration</em>.
                </li>
                <li>
                  Create <code className="font-mono text-[11px] text-ink bg-card px-1.5 py-0.5 rounded border border-line">.env.local</code> with the keys below, then restart <code className="font-mono text-[11px]">npm run dev</code>.
                </li>
              </ol>

              <div className="relative rounded-lg border border-line bg-card px-3 py-2.5 pr-10">
                <pre className="font-mono text-[10px] sm:text-[11px] text-ink overflow-x-auto leading-relaxed">
                  {ENV_SNIPPET}
                </pre>
                <button
                  type="button"
                  onClick={handleCopyEnv}
                  aria-label="Copy .env.local template"
                  className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-muted hover:bg-hover hover:text-ink"
                >
                  {copiedEnv ? (
                    <Check className="h-3.5 w-3.5 text-income" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          ) : !user ? (
            <div className="rounded-xl border border-income/30 bg-income-soft/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs">
                <p className="font-bold text-ink">Supabase is ready to connect</p>
                <p className="text-ink-secondary mt-0.5">
                  Sign in with Magic Link to sync your personal finances in the cloud.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setGuestBypass(false);
                }}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-income px-4 py-2 text-xs font-bold text-white hover:opacity-90"
              >
                <Mail className="h-3.5 w-3.5" />
                Sign In (Magic Link / Password)
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-line bg-subtle p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      syncStatus === 'error'
                        ? 'bg-expense-soft text-expense'
                        : syncStatus === 'syncing'
                        ? 'bg-wealth-soft text-wealth'
                        : 'bg-income-soft text-income'
                    }`}
                  >
                    {syncStatus === 'syncing' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Cloud className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0 text-xs">
                    <p className="font-bold text-ink truncate">{user.email}</p>
                    <p className="text-ink-secondary mt-0.5">
                      {syncStatus === 'syncing'
                        ? 'Syncing with Supabase...'
                        : syncStatus === 'error'
                        ? `Sync issue: ${syncError ?? 'Check connection'}`
                        : lastSyncedAt
                        ? `Synced · ${formatTimestamp(lastSyncedAt)}`
                        : 'Connected to Supabase Cloud'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void signOut();
                    setSettingsOpen(false);
                  }}
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-semibold text-ink-secondary hover:bg-expense-soft hover:text-expense"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={syncStatus === 'syncing'}
                  onClick={() => void syncNow()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-xs font-semibold text-ink hover:bg-hover disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-income" />
                  Sync Now
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowPwdForm((v) => !v);
                    setPwdError('');
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line bg-card px-3 text-xs font-semibold text-ink hover:bg-hover"
                >
                  <KeyRound className="h-3.5 w-3.5 text-ochre" />
                  Set Backup Password
                </button>

                {hasLocalGuestData && !confirmUploadLocal && (
                  <button
                    type="button"
                    onClick={() => setConfirmUploadLocal(true)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-wealth/30 bg-wealth-soft/60 px-3 text-xs font-semibold text-wealth hover:bg-wealth-soft"
                  >
                    <CloudUpload className="h-3.5 w-3.5" />
                    Upload Local Data to Cloud
                  </button>
                )}
              </div>

              {confirmUploadLocal && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-wealth/40 bg-wealth-soft/40 px-3 py-2 text-xs">
                  <span className="flex-1 text-ink font-medium">
                    Replace current cloud data with your saved local browser data?
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmUploadLocal(false)}
                    className="rounded-md bg-card px-2.5 py-1 font-semibold text-ink"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmUploadLocal(false);
                      void pushLocalToCloud();
                    }}
                    className="rounded-md bg-wealth px-2.5 py-1 font-bold text-white"
                  >
                    Replace &amp; Upload
                  </button>
                </div>
              )}

              {showPwdForm && (
                <form
                  onSubmit={handleSaveBackupPassword}
                  className="rounded-xl border border-line bg-card p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ink">
                      Set / Update Backup Password
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowPwdForm(false)}
                      className="text-[11px] font-semibold text-ink-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                  </div>
                  <p className="text-[11px] text-ink-secondary">
                    No email sent — lets you log in instantly on your phone even during email rate limits.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="relative">
                      <input
                        type={showNewPwd ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          if (pwdError) setPwdError('');
                        }}
                        placeholder="New password (min 6)"
                        className="w-full rounded-lg border border-line bg-subtle px-3 pr-9 py-2 text-xs text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPwd((v) => !v)}
                        aria-label={showNewPwd ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                      >
                        {showNewPwd ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                    <input
                      type={showNewPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (pwdError) setPwdError('');
                      }}
                      placeholder="Confirm password"
                      className="w-full rounded-lg border border-line bg-subtle px-3 py-2 text-xs text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none"
                    />
                  </div>
                  {pwdError && (
                    <p className="text-[11px] font-medium text-expense">{pwdError}</p>
                  )}
                  <button
                    type="submit"
                    disabled={pwdSaving}
                    className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg bg-espresso px-4 py-1.5 text-xs font-bold text-on-espresso hover:opacity-90 disabled:opacity-50"
                  >
                    {pwdSaving ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Save Password'
                    )}
                  </button>
                </form>
              )}
            </div>
          )}
        </section>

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

        {/* Install App (PWA) */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Install App (PWA)
          </h3>
          {isInstalled ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-income/30 bg-income-soft/45 px-4 py-3 text-xs">
              <Check className="h-4 w-4 text-income shrink-0" />
              <div>
                <p className="font-bold text-ink">Installed as App</p>
                <p className="text-ink-secondary">
                  Monetra is running in standalone app mode with offline shell caching.
                </p>
              </div>
            </div>
          ) : canInstall ? (
            <div className="rounded-xl border border-line bg-subtle p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs">
                <Smartphone className="h-4 w-4 text-income shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-ink">Add Monetra to your Home Screen</p>
                  <p className="text-ink-secondary mt-0.5">
                    Instant launch, fullscreen mobile UI &amp; quick expense shortcut.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const accepted = await promptInstall();
                  if (accepted) showToast('Monetra installed on your device!', 'success');
                }}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl hero-income-gradient px-4 py-2 text-xs font-bold text-white hover:opacity-95"
              >
                <Download className="h-3.5 w-3.5" />
                Install App
              </button>
            </div>
          ) : isIOS ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-line bg-subtle px-4 py-3 text-xs text-ink-secondary leading-relaxed">
              <Share className="h-4 w-4 text-ochre shrink-0 mt-0.5" />
              <span>
                On Safari (iPhone/iPad), tap <strong>Share</strong> →{' '}
                <strong>Add to Home Screen</strong> to install Monetra as a native-style app.
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-line bg-subtle px-4 py-3 text-xs text-ink-secondary leading-relaxed">
              <Smartphone className="h-4 w-4 text-ink-muted shrink-0 mt-0.5" />
              <span>
                Open your browser menu (⋮ or address bar icon) and select{' '}
                <strong>Install Monetra</strong> / <strong>Add to Home Screen</strong> once opened
                over HTTPS.
              </span>
            </div>
          )}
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
                  Erase all {user ? 'cloud & local' : 'saved'} transactions &amp; accounts?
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
            Active mode: {user ? `Supabase Cloud (${user.email})` : 'Local browser storage'} (
            {state.incomes.length} incomes, {state.expenses.length} expenses,{' '}
            {state.wealthAccounts.length} wealth accounts).
          </p>
        </section>
      </div>
    </Modal>
  );
};
