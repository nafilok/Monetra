-- =============================================================================
-- Monetra Cloud Database Schema (Supabase / PostgreSQL)
-- Run this script once in Supabase Dashboard -> SQL Editor -> New Query.
-- It is idempotent and safe to re-run.
-- =============================================================================

-- 1. User settings & smart surplus allocation rules
CREATE TABLE IF NOT EXISTS public.monetra_settings (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  invest_percent_from_fixed_savings integer NOT NULL DEFAULT 75
    CHECK (invest_percent_from_fixed_savings BETWEEN 0 AND 100),
  savings_percent_from_fixed_savings integer NOT NULL DEFAULT 25
    CHECK (savings_percent_from_fixed_savings BETWEEN 0 AND 100),
  additional_income_target text NOT NULL DEFAULT 'invest'
    CHECK (additional_income_target IN ('invest', 'savings', 'split')),
  monthly_budget_cap bigint,
  monthly_budget_caps jsonb NOT NULL DEFAULT '{}'::jsonb,
  monthly_category_budgets jsonb NOT NULL DEFAULT '{}'::jsonb,
  auto_carry_fixed_income boolean NOT NULL DEFAULT false,
  auto_carried_months text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Expense categories (default + custom, supports archiving)
CREATE TABLE IF NOT EXISTS public.categories (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  id text NOT NULL,
  name text NOT NULL,
  icon text NOT NULL DEFAULT 'Package',
  color text NOT NULL DEFAULT '#64748B',
  is_custom boolean NOT NULL DEFAULT false,
  is_archived boolean NOT NULL DEFAULT false,
  monthly_budget bigint,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

-- 3. Income entries (fixed vs additional)
CREATE TABLE IF NOT EXISTS public.incomes (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  id text NOT NULL,
  date date NOT NULL,
  month_key text NOT NULL,
  amount bigint NOT NULL CHECK (amount > 0),
  type text NOT NULL CHECK (type IN ('fixed', 'additional')),
  source text NOT NULL,
  note text,
  is_recurring boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_incomes_user_month
  ON public.incomes (user_id, month_key);

-- 4. Daily expense entries
CREATE TABLE IF NOT EXISTS public.expenses (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  id text NOT NULL,
  date date NOT NULL,
  time text,
  month_key text NOT NULL,
  amount bigint NOT NULL CHECK (amount > 0),
  category_id text NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_expenses_user_month
  ON public.expenses (user_id, month_key);

-- 5. Wealth accounts (assets & liabilities)
CREATE TABLE IF NOT EXISTS public.wealth_accounts (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  id text NOT NULL,
  name text NOT NULL,
  group_type text NOT NULL CHECK (group_type IN ('cash', 'ewallet', 'emergency', 'investment', 'liability')),
  balance bigint NOT NULL DEFAULT 0,
  institution text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

-- 6. Monthly net worth snapshots
CREATE TABLE IF NOT EXISTS public.wealth_snapshots (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month_key text NOT NULL,
  total_assets bigint NOT NULL DEFAULT 0,
  total_liabilities bigint NOT NULL DEFAULT 0,
  net_worth bigint NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, month_key)
);

-- 7. Balance update audit logs
CREATE TABLE IF NOT EXISTS public.wealth_balance_logs (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  id text NOT NULL,
  account_id text NOT NULL,
  account_name text NOT NULL,
  previous_balance bigint NOT NULL DEFAULT 0,
  new_balance bigint NOT NULL DEFAULT 0,
  delta bigint NOT NULL DEFAULT 0,
  reason text NOT NULL,
  month_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_wealth_logs_user_created
  ON public.wealth_balance_logs (user_id, created_at DESC);

-- 8. Realized monthly surplus allocation records
CREATE TABLE IF NOT EXISTS public.realized_months (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  month_key text NOT NULL,
  invest_amount bigint NOT NULL DEFAULT 0,
  savings_amount bigint NOT NULL DEFAULT 0,
  invest_account_id text NOT NULL,
  savings_account_id text NOT NULL,
  realized_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, month_key)
);

-- =============================================================================
-- Row Level Security (Strict Per-User Isolation)
-- =============================================================================

ALTER TABLE public.monetra_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wealth_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wealth_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wealth_balance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.realized_months ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "monetra_settings_owner" ON public.monetra_settings;
CREATE POLICY "monetra_settings_owner" ON public.monetra_settings
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "categories_owner" ON public.categories;
CREATE POLICY "categories_owner" ON public.categories
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "incomes_owner" ON public.incomes;
CREATE POLICY "incomes_owner" ON public.incomes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "expenses_owner" ON public.expenses;
CREATE POLICY "expenses_owner" ON public.expenses
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "wealth_accounts_owner" ON public.wealth_accounts;
CREATE POLICY "wealth_accounts_owner" ON public.wealth_accounts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "wealth_snapshots_owner" ON public.wealth_snapshots;
CREATE POLICY "wealth_snapshots_owner" ON public.wealth_snapshots
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "wealth_balance_logs_owner" ON public.wealth_balance_logs;
CREATE POLICY "wealth_balance_logs_owner" ON public.wealth_balance_logs
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "realized_months_owner" ON public.realized_months;
CREATE POLICY "realized_months_owner" ON public.realized_months
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- =============================================================================
-- Explicit Table Grants for Authenticated Users (Required on Hardened Projects)
-- =============================================================================

GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.monetra_settings,
  public.categories,
  public.incomes,
  public.expenses,
  public.wealth_accounts,
  public.wealth_snapshots,
  public.wealth_balance_logs,
  public.realized_months
TO authenticated;
