-- Add per-month Overall Monthly Budget overrides to monetra_settings.
-- Safe and idempotent to run multiple times in Supabase SQL Editor.
ALTER TABLE public.monetra_settings
  ADD COLUMN IF NOT EXISTS monthly_budget_caps jsonb NOT NULL DEFAULT '{}'::jsonb;
