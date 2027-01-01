-- Add per-month custom category budget overrides (JSONB) for Adaptive Category Budgets
ALTER TABLE public.monetra_settings
  ADD COLUMN IF NOT EXISTS monthly_category_budgets jsonb NOT NULL DEFAULT '{}'::jsonb;