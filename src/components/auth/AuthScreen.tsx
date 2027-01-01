import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const AuthScreen: React.FC = () => {
  const {
    authUrlError,
    clearAuthUrlError,
    sendMagicLink,
    verifyEmailOtp,
    signInWithPassword,
    signUpWithPassword,
    setGuestBypass,
  } = useAuth();

  const [method, setMethod] = useState<'magic' | 'password'>('magic');
  const [passwordMode, setPasswordMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [signUpConfirmEmail, setSignUpConfirmEmail] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const handleSendMagic = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await sendMagicLink(email);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setSentTo(email.trim().toLowerCase());
    setCooldown(60);
  };

  const handleResend = async () => {
    if (!sentTo || cooldown > 0) return;
    setError('');
    setSubmitting(true);
    const res = await sendMagicLink(sentTo);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setCooldown(60);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sentTo) return;
    setError('');
    setVerifying(true);
    const res = await verifyEmailOtp(sentTo, otpCode);
    setVerifying(false);
    if (res.error) {
      setError(res.error);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSignUpConfirmEmail(null);
    setSubmitting(true);

    if (passwordMode === 'signin') {
      const res = await signInWithPassword(email, password);
      setSubmitting(false);
      if (res.error) {
        if (res.error.toLowerCase().includes('invalid login credentials')) {
          setError(
            'Invalid email or password. If you previously signed in with Magic Link, set a backup password first inside Settings & Data on your signed-in device.'
          );
        } else {
          setError(res.error);
        }
      }
      return;
    }

    const res = await signUpWithPassword(email, password);
    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.needsEmailConfirm) {
      setSignUpConfirmEmail(email.trim().toLowerCase());
    }
  };

  const switchMethod = (next: 'magic' | 'password') => {
    setMethod(next);
    setError('');
    clearAuthUrlError();
    setSignUpConfirmEmail(null);
  };

  const displayError = error || authUrlError || '';

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl hero-income-gradient text-white shadow-hero mb-4">
            <BookOpen className="h-7 w-7" />
          </div>
          <h1 className="font-headline text-3xl font-bold tracking-tight text-ink">Monetra</h1>
          <p className="mt-1.5 text-sm text-ink-secondary max-w-xs">
            Sign in to sync your personal finances across phone &amp; laptop.
          </p>
        </div>

        {/* Auth Card */}
        <section className="rounded-2xl border border-line bg-card p-6 sm:p-7 shadow-sm space-y-5">
          {/* Segmented Method Switcher */}
          <div className="grid grid-cols-2 rounded-xl bg-muted p-1">
            <button
              type="button"
              onClick={() => switchMethod('magic')}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-all ${
                method === 'magic'
                  ? 'bg-card text-ink shadow-sm'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              Magic Link
            </button>
            <button
              type="button"
              onClick={() => switchMethod('password')}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-all ${
                method === 'password'
                  ? 'bg-card text-ink shadow-sm'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              Password
            </button>
          </div>

          {method === 'magic' ? (
            !sentTo ? (
              <form onSubmit={handleSendMagic} className="space-y-4">
                <div>
                  <label
                    htmlFor="magic-email"
                    className="mb-1.5 block text-xs font-semibold text-ink-secondary"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="magic-email"
                      type="email"
                      required
                      autoComplete="email"
                      autoFocus
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError('');
                        if (authUrlError) clearAuthUrlError();
                      }}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-line bg-subtle pl-10 pr-4 py-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none focus:ring-2 focus:ring-espresso/15"
                    />
                  </div>
                </div>

                {displayError && (
                  <div className="rounded-xl border border-expense/30 bg-expense-soft px-3.5 py-2.5 text-xs font-medium text-expense space-y-1.5">
                    <p>{displayError}</p>
                    {displayError.toLowerCase().includes('rate limit') && (
                      <button
                        type="button"
                        onClick={() => switchMethod('password')}
                        className="font-bold underline underline-offset-2 text-ink"
                      >
                        Switch to Password login instead →
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl hero-income-gradient px-4 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60 transition-opacity"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending Magic Link...
                    </>
                  ) : (
                    <>
                      Send Magic Link
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <div className="flex items-start gap-2 rounded-xl bg-subtle px-3.5 py-2.5 text-[11px] text-ink-secondary leading-relaxed">
                  <ShieldCheck className="h-4 w-4 text-income shrink-0 mt-0.5" />
                  <span>
                    No password required. Your data is isolated by Supabase Row Level Security so
                    only your email can access it.
                  </span>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl border border-income/30 bg-income-soft/60 p-4 flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-income shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-bold text-ink">Magic link sent!</p>
                    <p className="text-ink-secondary mt-0.5">
                      Open the email sent to{' '}
                      <span className="font-mono font-semibold text-ink break-all">{sentTo}</span>{' '}
                      and click the sign-in link.
                    </p>
                  </div>
                </div>

                {/* Optional 6-digit OTP code input (helpful on mobile browsers) */}
                <form onSubmit={handleVerifyOtp} className="space-y-3 pt-1">
                  <label
                    htmlFor="magic-otp"
                    className="block text-xs font-semibold text-ink-secondary"
                  >
                    Or paste the 6-digit code from your email
                  </label>
                  <div className="relative">
                    <KeyRound className="h-4 w-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="magic-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      value={otpCode}
                      onChange={(e) => {
                        setOtpCode(e.target.value.replace(/\D/g, ''));
                        if (error) setError('');
                      }}
                      placeholder="123456"
                      className="w-full rounded-xl border border-line bg-subtle pl-10 pr-4 py-2.5 font-mono text-base font-bold tracking-[0.25em] text-ink placeholder:text-ink-muted/50 placeholder:tracking-normal focus:border-espresso focus:outline-none tabular-nums"
                    />
                  </div>

                  {error && (
                    <p className="rounded-xl border border-expense/30 bg-expense-soft px-3.5 py-2 text-xs font-medium text-expense">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={verifying || otpCode.length < 6}
                    className="w-full inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-espresso px-4 py-2.5 text-sm font-bold text-on-espresso hover:opacity-90 disabled:opacity-45 transition-opacity"
                  >
                    {verifying ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      'Verify Code'
                    )}
                  </button>
                </form>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-line text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setSentTo(null);
                      setOtpCode('');
                      setError('');
                    }}
                    className="font-semibold text-ink-secondary hover:text-ink"
                  >
                    Use a different email
                  </button>
                  <button
                    type="button"
                    disabled={cooldown > 0 || submitting}
                    onClick={handleResend}
                    className="font-semibold text-ochre hover:underline disabled:text-ink-muted disabled:no-underline"
                  >
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend link'}
                  </button>
                </div>
              </div>
            )
          ) : (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="pwd-email"
                  className="mb-1.5 block text-xs font-semibold text-ink-secondary"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="pwd-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-line bg-subtle pl-10 pr-4 py-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none focus:ring-2 focus:ring-espresso/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="pwd-input"
                  className="mb-1.5 block text-xs font-semibold text-ink-secondary"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="pwd-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete={passwordMode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-line bg-subtle pl-10 pr-11 py-3 text-sm text-ink placeholder:text-ink-muted/70 focus:border-espresso focus:outline-none focus:ring-2 focus:ring-espresso/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {signUpConfirmEmail && (
                <div className="rounded-xl border border-income/30 bg-income-soft/60 px-3.5 py-2.5 text-xs text-ink">
                  Account created! Please check{' '}
                  <span className="font-mono font-semibold">{signUpConfirmEmail}</span> to confirm
                  your email before signing in.
                </div>
              )}

              {error && (
                <p className="rounded-xl border border-expense/30 bg-expense-soft px-3.5 py-2.5 text-xs font-medium text-expense leading-relaxed">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl hero-income-gradient px-4 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60 transition-opacity"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {passwordMode === 'signin' ? 'Signing In...' : 'Creating Account...'}
                  </>
                ) : (
                  <>
                    {passwordMode === 'signin' ? 'Sign In with Password' : 'Create Account'}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                    setError('');
                    setSignUpConfirmEmail(null);
                  }}
                  className="text-xs font-semibold text-ochre hover:underline"
                >
                  {passwordMode === 'signin'
                    ? 'New user? Create account with password'
                    : 'Already have an account? Sign in'}
                </button>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-subtle px-3.5 py-2.5 text-[11px] text-ink-secondary leading-relaxed">
                <KeyRound className="h-4 w-4 text-ochre shrink-0 mt-0.5" />
                <span>
                  Instant login with zero email rate limits. Already signed in via Magic Link on
                  another device? Set your backup password anytime in{' '}
                  <strong>Settings &amp; Data → Set Backup Password</strong>.
                </span>
              </div>
            </form>
          )}
        </section>

        {/* Secondary bypass for local demo preview */}
        <div className="text-center">
          <button
            type="button"
            onClick={() => setGuestBypass(true)}
            className="text-xs font-semibold text-ink-muted hover:text-ink transition-colors underline underline-offset-4"
          >
            Continue in Local Mode (without cloud sync)
          </button>
        </div>
      </div>
    </div>
  );
};
