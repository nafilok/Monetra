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
- **Persistence & Migration**: Automatic `localStorage` persistence via a clean storage adapter interface, JSON backup/restore, CSV export & import (supporting both standard tabular CSV and Google Sheets monthly matrix CSV), demo dataset, and Reset to Empty.

## Getting Started

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start local Vite dev server
- `npm run build` — Type-check (`tsc -b`) and build production bundle
- `npm run test` — Run unit tests (`vitest run`)
