# Monetra — Personal Finance, Budgeting & Net Worth Tracker

Monetra is an adaptive **mobile & desktop** personal finance web app designed for Indonesian Rupiah (`IDR / Rp`) daily money journaling, smart budgeting, surplus allocation, and net worth tracking.

## Features

- **Adaptive UI (Mobile & Desktop)**:
  - **Mobile (`< 1024px`)**: Fixed bottom navigation bar (5 tabs), thumb-reachable Floating Action Button (`+`), bottom-sheet modals, single-column compact cards, 44×44px+ touch targets.
  - **Desktop (`≥ 1024px`)**: Collapsible left sidebar with quick transaction CTA (`N` keyboard shortcut), Bento Grid dashboard, dense sortable transaction table, and day-by-day journal inspector.
  - **Light & Dark Mode** with warm paper surfaces, crisp `tabular-nums` (`Space Mono`), and semantic status colors (Emerald for Income/Surplus, Coral for Expenses/Overbudget, Amber for 80–99% warnings, Indigo/Teal for Investments & Net Worth).
- **Prominent Monthly Income Hero**: Separates Fixed Income (with optional recurring carry-over) vs Additional Income, Net Cashflow, Savings Rate %, and expandable entry breakdown.
- **Daily Expense Journal & Heatmap**: Multiple transactions per day, auto-formatted Rupiah input (`Rp 15.000`), searchable notes, 10 built-in categories + custom category manager (icon, badge color, budget, archive), daily subtotal grouping, and Spending Calendar Heatmap highlighting No-Spend Days (`Rp 0`).
- **Budgeting & Smart Surplus Allocation**: Monthly cap & per-category progress bars, Daily Safe-to-Spend calculation, configurable Invest/Savings split ratio (default 75% / 25%), and Additional Income routing (`100% Invest` / `100% Savings` / `Split`).
- **Net Worth Tracker**: Multi-account tracking (`Cash/Bank`, `E-Wallet`, `Emergency Fund`, `Investment`, `Liability`), historical growth chart, 1-click Monthly Allocation Realization, and Balance Update History log.
- **Analytics**: Monthly & Annual/YTD views, daily spending bar/area chart, category donut/bar distribution + summary table (total, share %, count, mean/tx), and Month-over-Month Income vs Expenses vs Surplus trends.
- **Persistence & Migration**: Local browser persistence (`localStorage`), optional **Supabase PostgreSQL Cloud Sync + Magic Link Auth** (strict Row Level Security per user), JSON backup/restore, CSV export & import (standard tabular CSV and Google Sheets monthly matrix CSV), demo dataset, and Reset to Empty.

## Getting Started

```bash
npm install
npm run dev
```

## Supabase Cloud Sync & Magic Link Setup

Monetra works immediately in **Local Mode** out of the box. To enable private cross-device sync (phone & laptop) with **Magic Link** login:

1. **Create a free Supabase project** at https://supabase.com.
2. **Create the database tables & RLS policies**:
   - Open **SQL Editor → New Query** in your Supabase Dashboard.
   - Paste the contents of [`supabase/migrations/001_monetra_schema.sql`](supabase/migrations/001_monetra_schema.sql) and click **Run**.
3. **Configure Magic Link Auth**:
   - Go to **Authentication → Providers → Email** and make sure **Email** is enabled (Magic Link / Email OTP is enabled by default).
   - Go to **Authentication → URL Configuration**:
     - Set **Site URL** to `http://localhost:5173` (update to your production HTTPS URL once deployed).
     - Add `http://localhost:5173/**` and `http://127.0.0.1:5173/**` under **Redirect URLs**.
4. **Add your project keys**:
   - Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (found under **Project Settings → API**).
   - Restart `npm run dev`. A fresh cloud account automatically starts clean with the 10 default categories (ready for your real data or Google Sheets CSV import).

> **Note:** Never commit `.env.local` to Git (it is already listed in `.gitignore`). The client uses only the public anon/publishable key, and strict Row Level Security (`auth.uid() = user_id`) isolates every row to your account.

## Install as App (PWA)

Monetra ships with a Web App Manifest, custom emerald icons, home-screen **Log Expense** shortcut (`/?action=quick-log`), and a Workbox Service Worker that caches static assets while keeping all Supabase calls strictly `NetworkOnly` (never stale).

- **Android / Chrome / Edge**: Open your deployed HTTPS URL → tap **Settings & Data → Install App** (or browser menu → *Install app*).
- **iOS (Safari)**: Open your deployed HTTPS URL → tap **Share** → **Add to Home Screen**.

## Deploy to Production (Vercel / Cloudflare Pages)

1. Push this repository to GitHub (`.env` and `*-import.json` are already gitignored).
2. Import the repo in **Vercel** (or **Cloudflare Pages** / **Netlify**):
   - Build command: `npm run build`
   - Output directory: `dist`
   - Add Environment Variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
   - `vercel.json` and `public/_redirects` are already included for SPA routing and no-cache headers on `sw.js` & `manifest.webmanifest`.
3. Update **Supabase Dashboard → Authentication → URL Configuration**:
   - Set **Site URL** to `https://<your-production-domain>`
   - Add `https://<your-production-domain>/**` to **Redirect URLs** so Magic Link logins redirect straight back to your live app.

## Scripts

- `npm run dev` — Start local Vite dev server
- `npm run build` — Type-check (`tsc -b`) and build production bundle
- `npm run test` — Run unit tests (`vitest run`)
