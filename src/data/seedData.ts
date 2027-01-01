import { DEFAULT_CATEGORIES } from './defaultCategories';
import type {
  Expense,
  Income,
  MonetraState,
  WealthAccount,
  WealthBalanceLog,
  WealthSnapshot,
} from '../types/finance';

function makeExpense(
  id: string,
  date: string,
  amount: number,
  categoryId: string,
  note?: string,
  time = '12:30'
): Expense {
  return {
    id,
    date,
    time,
    monthKey: date.slice(0, 7),
    amount,
    categoryId,
    note,
    createdAt: `${date}T${time}:00+07:00`,
  };
}

function makeIncome(
  id: string,
  date: string,
  amount: number,
  type: 'fixed' | 'additional',
  source: string,
  note?: string,
  isRecurring = false
): Income {
  return {
    id,
    date,
    monthKey: date.slice(0, 7),
    amount,
    type,
    source,
    note,
    isRecurring,
    createdAt: `${date}T09:00:00+07:00`,
  };
}

export function createSeedState(): MonetraState {
  const incomes: Income[] = [
    // September 2026
    makeIncome('inc-sep-1', '2026-09-01', 5500000, 'fixed', 'Monthly Allowance & Salary', 'Primary monthly inflow', true),
    makeIncome('inc-sep-2', '2026-09-18', 780000, 'additional', 'Hasil Warteg', 'Profit share from September warteg sales'),

    // October 2026
    makeIncome('inc-oct-1', '2026-10-01', 5500000, 'fixed', 'Monthly Allowance & Salary', 'Primary monthly inflow', true),
    makeIncome('inc-oct-2', '2026-10-14', 1200000, 'additional', 'UI Freelance Mini-Sprint', 'Landing page redesign for campus org'),
    makeIncome('inc-oct-3', '2026-10-27', 650000, 'additional', 'Hasil Warteg', 'Net profit share October'),

    // November 2026 (echoes the user's sheet vocabulary)
    makeIncome('inc-nov-1', '2026-11-01', 5800000, 'fixed', 'Monthly Allowance & Salary', 'Base monthly inflow', true),
    makeIncome('inc-nov-2', '2026-11-22', 997000, 'additional', 'Hasil Warteg', 'Extra income from warteg'),
    makeIncome('inc-nov-3', '2026-11-26', 350000, 'additional', 'Dividend & Cashback', 'Money market yield + card cashback'),

    // December 2026 (active month on first load)
    makeIncome('inc-dec-1', '2026-12-01', 6000000, 'fixed', 'Monthly Allowance & Salary', 'Regular monthly transfer', true),
    makeIncome('inc-dec-2', '2026-12-16', 1150000, 'additional', 'Hasil Warteg', 'December strong lunch sales'),
    makeIncome('inc-dec-3', '2026-12-23', 1500000, 'additional', 'Year-End Project Bonus', 'Client bonus for mobile dashboard handoff'),
  ];

  const expenses: Expense[] = [
    // --- September 2026 ---
    makeExpense('exp-sep-1', '2026-09-01', 28000, 'cat-daily-meal', 'Warteg Bahari ayam + orek', '12:15'),
    makeExpense('exp-sep-2', '2026-09-01', 100000, 'cat-utilities', 'Token listrik kos', '19:40'),
    makeExpense('exp-sep-3', '2026-09-03', 42000, 'cat-daily-meal', 'Soto Betawi + nasi', '12:45'),
    makeExpense('exp-sep-4', '2026-09-03', 24000, 'cat-snacking', 'Kopi susu gula aren', '15:20'),
    makeExpense('exp-sep-5', '2026-09-05', 38000, 'cat-transport', 'Gojek + KRL UI', '08:15'),
    makeExpense('exp-sep-6', '2026-09-05', 65000, 'cat-laundry', 'Laundry kiloan 6kg + deterjen', '17:00'),
    makeExpense('exp-sep-7', '2026-09-08', 115000, 'cat-daily-meal', 'Makan bareng tim proyek', '19:30'),
    makeExpense('exp-sep-8', '2026-09-10', 85000, 'cat-self-care', 'Sunscreen & facial wash refill', '20:10'),
    makeExpense('exp-sep-9', '2026-09-12', 220000, 'cat-daily-meal', 'Weekly meal prep & groceries', '10:30'),
    makeExpense('exp-sep-10', '2026-09-12', 65000, 'cat-entertainment', 'Cinema night ticket', '19:00'),
    makeExpense('exp-sep-11', '2026-09-14', 180000, 'cat-utilities', 'Internet WiFi + mobile data', '09:15'),
    makeExpense('exp-sep-12', '2026-09-16', 145000, 'cat-daily-meal', 'Ayam Bakar + sayur lodeh (3 days)', '13:00'),
    makeExpense('exp-sep-13', '2026-09-18', 135000, 'cat-leisure', 'Board game cafe weekend', '16:00'),
    makeExpense('exp-sep-14', '2026-09-20', 92000, 'cat-transport', 'Commute pass + parking', '09:00'),
    makeExpense('exp-sep-15', '2026-09-22', 195000, 'cat-daily-meal', 'Ramen & gyudon dinner', '19:20'),
    makeExpense('exp-sep-16', '2026-09-24', 150000, 'cat-gifts', 'Birthday lunch contribution', '13:45'),
    makeExpense('exp-sep-17', '2026-09-26', 185000, 'cat-daily-meal', 'Nasi Padang + canteen week', '12:20'),
    makeExpense('exp-sep-18', '2026-09-28', 78000, 'cat-snacking', 'Martabak manis & teh tarik', '20:30'),
    makeExpense('exp-sep-19', '2026-09-30', 345000, 'cat-daily-meal', 'Groceries restock end of month', '17:50'),
    makeExpense('exp-sep-20', '2026-09-30', 110000, 'cat-others', 'USB-C cable & desk notebook', '18:10'),

    // --- October 2026 ---
    makeExpense('exp-oct-1', '2026-10-01', 110000, 'cat-utilities', 'Token listrik Oktober', '09:00'),
    makeExpense('exp-oct-2', '2026-10-02', 45000, 'cat-daily-meal', 'Nasi uduk + ayam goreng', '12:15'),
    makeExpense('exp-oct-3', '2026-10-02', 26000, 'cat-snacking', 'Iced matcha latte', '15:10'),
    makeExpense('exp-oct-4', '2026-10-04', 72000, 'cat-transport', 'Gojek roundtrip campus', '08:25'),
    makeExpense('exp-oct-5', '2026-10-05', 280000, 'cat-daily-meal', 'Meal prep & pantry restock', '11:00'),
    makeExpense('exp-oct-6', '2026-10-07', 125000, 'cat-laundry', 'Laundry + room freshener', '18:00'),
    makeExpense('exp-oct-7', '2026-10-09', 165000, 'cat-leisure', 'Museum visit + brunch', '10:30'),
    makeExpense('exp-oct-8', '2026-10-10', 180000, 'cat-utilities', 'Fiber internet & data plan', '09:40'),
    makeExpense('exp-oct-9', '2026-10-11', 210000, 'cat-daily-meal', 'Steakhouse dinner with friends', '19:45'),
    makeExpense('exp-oct-10', '2026-10-13', 95000, 'cat-self-care', 'Haircut + pomade', '16:30'),
    makeExpense('exp-oct-11', '2026-10-15', 55000, 'cat-snacking', 'Croissant & americano', '14:20'),
    makeExpense('exp-oct-12', '2026-10-17', 240000, 'cat-daily-meal', 'Bento boxes & rice bowls', '12:30'),
    makeExpense('exp-oct-13', '2026-10-19', 110000, 'cat-entertainment', 'Streaming + concert livestream', '20:00'),
    makeExpense('exp-oct-14', '2026-10-21', 88000, 'cat-transport', 'KRL & toll split', '08:50'),
    makeExpense('exp-oct-15', '2026-10-23', 195000, 'cat-gifts', 'Gift for cousin graduation', '14:15'),
    makeExpense('exp-oct-16', '2026-10-25', 225000, 'cat-daily-meal', 'Sushi Tei split bill', '19:15'),
    makeExpense('exp-oct-17', '2026-10-27', 98000, 'cat-snacking', 'Boba & dimsum night', '20:20'),
    makeExpense('exp-oct-18', '2026-10-29', 175000, 'cat-daily-meal', 'Mid-week warteg + dinner', '13:10'),
    makeExpense('exp-oct-19', '2026-10-30', 64000, 'cat-others', 'Printing & stationery', '15:00'),

    // --- November 2026 (inspired by CatatanKas sheet) ---
    makeExpense('exp-nov-1', '2026-11-01', 35000, 'cat-daily-meal', 'Warteg lunch & dinner', '12:30'),
    makeExpense('exp-nov-2', '2026-11-01', 15000, 'cat-snacking', 'Es teh & gorengan', '16:00'),
    makeExpense('exp-nov-3', '2026-11-01', 18000, 'cat-self-care', 'Sabun cuci muka sachet', '20:00'),
    makeExpense('exp-nov-4', '2026-11-01', 30333, 'cat-entertainment', 'Spotify Duo share', '21:10'),
    makeExpense('exp-nov-5', '2026-11-02', 63000, 'cat-gifts', 'Kado Allen', '14:20'),
    makeExpense('exp-nov-6', '2026-11-02', 48510, 'cat-entertainment', 'Samsara ticket', '19:00'),
    makeExpense('exp-nov-7', '2026-11-03', 94400, 'cat-snacking', 'Sakura bracelet & snack', '15:40'),
    makeExpense('exp-nov-8', '2026-11-06', 60000, 'cat-utilities', 'Paket data bulanan', '08:15'),
    makeExpense('exp-nov-9', '2026-11-06', 14000, 'cat-daily-meal', 'Bubur ayam pagi', '08:45'),
    makeExpense('exp-nov-10', '2026-11-07', 55000, 'cat-daily-meal', 'Ayam madura + 1 traktir bapak Gojek', '13:00'),
    makeExpense('exp-nov-11', '2026-11-07', 15500, 'cat-transport', 'Gojek Gambir Cikini + KRL Cikini Bogor', '17:30'),
    makeExpense('exp-nov-12', '2026-11-07', 38500, 'cat-transport', 'Gojek stasiun ke rumah', '18:25'),
    makeExpense('exp-nov-13', '2026-11-08', 64000, 'cat-daily-meal', 'McDonald’s dinner', '19:10'),
    makeExpense('exp-nov-14', '2026-11-08', 50000, 'cat-snacking', 'Kebab scam', '20:40'),
    makeExpense('exp-nov-15', '2026-11-08', 33000, 'cat-transport', 'Tol + parkir UI', '14:00'),
    makeExpense('exp-nov-16', '2026-11-10', 101650, 'cat-utilities', 'Token listrik November', '09:30'),
    makeExpense('exp-nov-17', '2026-11-10', 68000, 'cat-daily-meal', 'Makan siang kampus & makan malam', '13:20'),
    makeExpense('exp-nov-18', '2026-11-12', 462400, 'cat-daily-meal', 'Hachi Grill 2 pax', '19:00'),
    makeExpense('exp-nov-19', '2026-11-12', 26200, 'cat-self-care', 'Treats for Taby', '17:15'),
    makeExpense('exp-nov-20', '2026-11-12', 100000, 'cat-entertainment', 'Fun City arcade', '20:30'),
    makeExpense('exp-nov-21', '2026-11-15', 142000, 'cat-laundry', 'Laundry bulanan + bed cover', '11:20'),
    makeExpense('exp-nov-22', '2026-11-18', 65000, 'cat-entertainment', 'Bioskop Hunger Games 2nd Quarter Quell', '18:45'),
    makeExpense('exp-nov-23', '2026-11-18', 39000, 'cat-daily-meal', 'Nasi goreng kambing', '21:10'),
    makeExpense('exp-nov-24', '2026-11-21', 165000, 'cat-daily-meal', 'Weekly groceries & eggs', '10:00'),
    makeExpense('exp-nov-25', '2026-11-23', 44000, 'cat-snacking', 'Kopi Kenangan + roti', '15:15'),
    makeExpense('exp-nov-26', '2026-11-25', 120000, 'cat-leisure', 'Coffee shop coworking day', '13:30'),
    makeExpense('exp-nov-27', '2026-11-27', 258325, 'cat-daily-meal', 'Ebiga Jjampong dinner', '19:30'),
    makeExpense('exp-nov-28', '2026-11-28', 85000, 'cat-self-care', 'Moisturizer refill', '16:10'),
    makeExpense('exp-nov-29', '2026-11-29', 74000, 'cat-transport', 'Gojek + KRL weekend trip', '11:50'),
    makeExpense('exp-nov-30', '2026-11-30', 55000, 'cat-others', 'Phone screen protector', '17:40'),

    // --- December 2026 (Active default month; includes Safe, Amber Warning, & Overbudget examples) ---
    makeExpense('exp-dec-1', '2026-12-01', 150000, 'cat-utilities', 'Token listrik Desember', '08:30'),
    makeExpense('exp-dec-2', '2026-12-01', 32000, 'cat-daily-meal', 'Warteg Bahari nasi rames + telur', '12:20'),
    makeExpense('exp-dec-3', '2026-12-01', 22000, 'cat-snacking', 'Kopi susu aren', '15:30'),
    makeExpense('exp-dec-4', '2026-12-02', 45000, 'cat-daily-meal', 'Ayam geprek sambal matah', '12:45'),
    makeExpense('exp-dec-5', '2026-12-02', 18000, 'cat-transport', 'KRL + JakLingko', '08:05'),
    makeExpense('exp-dec-6', '2026-12-03', 68000, 'cat-daily-meal', 'Moku Moku Nikudon', '13:10'),
    makeExpense('exp-dec-7', '2026-12-03', 42000, 'cat-snacking', 'Donat & matcha latte', '16:25'),
    // Day 04: Intentional No-Spend Day
    makeExpense('exp-dec-8', '2026-12-05', 85000, 'cat-laundry', 'Laundry kiloan 7kg', '10:30'),
    makeExpense('exp-dec-9', '2026-12-05', 148000, 'cat-daily-meal', 'Suki & dimsum weekend lunch', '13:00'),
    makeExpense('exp-dec-10', '2026-12-05', 56000, 'cat-transport', 'Gojek + parking', '18:20'),
    // Day 06: Intentional No-Spend Day
    makeExpense('exp-dec-11', '2026-12-07', 215000, 'cat-utilities', 'Internet fiber + cloud backup', '09:15'),
    makeExpense('exp-dec-12', '2026-12-07', 38000, 'cat-daily-meal', 'Soto lamongan + es jeruk', '12:40'),
    makeExpense('exp-dec-13', '2026-12-08', 65000, 'cat-daily-meal', 'Nasi padang rendang + perkedel', '12:15'),
    makeExpense('exp-dec-14', '2026-12-08', 95000, 'cat-self-care', 'Haircut & scalp tonic', '17:00'),
    makeExpense('exp-dec-15', '2026-12-09', 29000, 'cat-transport', 'Gojek ke stasiun + KRL', '08:10'),
    makeExpense('exp-dec-16', '2026-12-09', 54000, 'cat-snacking', 'Bakso malang & es campur', '16:00'),
    makeExpense('exp-dec-17', '2026-12-10', 112000, 'cat-daily-meal', 'Ramen Ya! + gyoza', '19:20'),
    makeExpense('exp-dec-18', '2026-12-10', 89000, 'cat-leisure', 'Bookstore paperback purchase', '20:15'),
    // Day 11: Intentional No-Spend Day
    makeExpense('exp-dec-19', '2026-12-12', 135000, 'cat-daily-meal', '12.12 Pizza night split', '19:30'),
    makeExpense('exp-dec-20', '2026-12-12', 140000, 'cat-self-care', 'Skincare 12.12 bundle', '21:00'),
    makeExpense('exp-dec-21', '2026-12-12', 120000, 'cat-gifts', 'Secret Santa gift box', '15:00'),
    makeExpense('exp-dec-22', '2026-12-13', 185000, 'cat-leisure', 'Mini golf + cafe hangout', '16:30'),
    makeExpense('exp-dec-23', '2026-12-14', 44000, 'cat-daily-meal', 'Katsu curry bento', '12:30'),
    makeExpense('exp-dec-24', '2026-12-14', 32000, 'cat-transport', 'MRT + Gojek', '08:25'),
    makeExpense('exp-dec-25', '2026-12-15', 75000, 'cat-utilities', 'Mobile data top-up', '09:00'),
    makeExpense('exp-dec-26', '2026-12-15', 62000, 'cat-snacking', 'Cold brew & almond croissant', '14:40'),
    // Day 16: Intentional No-Spend Day
    makeExpense('exp-dec-27', '2026-12-17', 98000, 'cat-daily-meal', 'Ayam Bakar Wong Solo + traktir teman', '19:00'),
    makeExpense('exp-dec-28', '2026-12-18', 115000, 'cat-entertainment', 'IMAX movie ticket + popcorn', '19:15'),
    makeExpense('exp-dec-29', '2026-12-18', 48000, 'cat-transport', 'Gojek pulang bioskop', '22:05'),
    makeExpense('exp-dec-30', '2026-12-19', 165000, 'cat-laundry', 'Dry clean jacket + household soap', '11:00'),
    makeExpense('exp-dec-31', '2026-12-19', 175000, 'cat-gifts', 'Year-end treats for family', '17:30'),
    // Day 20: Intentional No-Spend Day
    makeExpense('exp-dec-32', '2026-12-21', 78000, 'cat-daily-meal', 'Moku Moku Beef Yakiniku', '13:05'),
    makeExpense('exp-dec-33', '2026-12-21', 96000, 'cat-snacking', 'Ice cream & waffles night', '20:10'),
    makeExpense('exp-dec-34', '2026-12-22', 120000, 'cat-daily-meal', 'Groceries & cooking supplies', '17:20'),
    makeExpense('exp-dec-35', '2026-12-22', 54000, 'cat-self-care', 'Hair clip & lip balm', '18:00'),
    makeExpense('exp-dec-36', '2026-12-23', 88000, 'cat-transport', 'Airport train drop-off split', '07:45'),
    makeExpense('exp-dec-37', '2026-12-24', 240000, 'cat-daily-meal', 'Christmas Eve family dinner', '19:30'),
    makeExpense('exp-dec-38', '2026-12-24', 155000, 'cat-entertainment', 'Board game & holiday karaoke', '21:15'),
    makeExpense('exp-dec-39', '2026-12-25', 142000, 'cat-snacking', 'Holiday cookies & specialty coffee', '15:20'),
    // Day 26: Intentional No-Spend Day
    makeExpense('exp-dec-40', '2026-12-27', 92000, 'cat-daily-meal', 'Sate Taichan + lontong', '19:45'),
    makeExpense('exp-dec-41', '2026-12-27', 76000, 'cat-snacking', 'Gelato double scoop', '20:40'),
    makeExpense('exp-dec-42', '2026-12-28', 68000, 'cat-others', 'USB hub adapter replacement', '14:30'),
    makeExpense('exp-dec-43', '2026-12-29', 82000, 'cat-daily-meal', 'Bakmi GM + pangsit goreng', '12:50'),
    makeExpense('exp-dec-44', '2026-12-30', 55000, 'cat-transport', 'Gojek + KRL errand loop', '16:15'),
    makeExpense('exp-dec-45', '2026-12-31', 190000, 'cat-daily-meal', 'New Year’s Eve BBQ contribution', '18:30'),
    makeExpense('exp-dec-46', '2026-12-31', 110000, 'cat-entertainment', 'NYE bowling & arcade', '21:30'),
    makeExpense('exp-dec-47', '2026-12-31', 90000, 'cat-snacking', 'Late-night coffee & snacks', '22:45'),
  ];

  const wealthAccounts: WealthAccount[] = [
    {
      id: 'acc-bca',
      name: 'BCA Main Account',
      group: 'cash',
      balance: 8450000,
      institution: 'BCA',
      updatedAt: '2026-12-31T18:00:00+07:00',
    },
    {
      id: 'acc-ewallet',
      name: 'GoPay & OVO Wallet',
      group: 'ewallet',
      balance: 1280000,
      institution: 'GoPay / OVO',
      updatedAt: '2026-12-31T18:00:00+07:00',
    },
    {
      id: 'acc-emergency',
      name: 'Emergency Fund (RDPU)',
      group: 'emergency',
      balance: 14500000,
      institution: 'Bibit',
      updatedAt: '2026-12-30T10:00:00+07:00',
    },
    {
      id: 'acc-stocks',
      name: 'IDX Blue-Chip Stocks & Index',
      group: 'investment',
      balance: 21750000,
      institution: 'Stockbit / Bibit',
      updatedAt: '2026-12-30T16:30:00+07:00',
    },
    {
      id: 'acc-gold',
      name: 'Digital Gold Reserve',
      group: 'investment',
      balance: 6850000,
      institution: 'Pegadaian Digital',
      updatedAt: '2026-12-28T11:20:00+07:00',
    },
    {
      id: 'acc-liability',
      name: 'Laptop 0% Installment',
      group: 'liability',
      balance: 2400000,
      institution: 'PayLater 0%',
      updatedAt: '2026-12-25T09:00:00+07:00',
    },
  ];

  const wealthSnapshots: WealthSnapshot[] = [
    {
      monthKey: '2026-09',
      totalAssets: 42300000,
      totalLiabilities: 4800000,
      netWorth: 37500000,
    },
    {
      monthKey: '2026-10',
      totalAssets: 45950000,
      totalLiabilities: 4000000,
      netWorth: 41950000,
    },
    {
      monthKey: '2026-11',
      totalAssets: 49200000,
      totalLiabilities: 3200000,
      netWorth: 46000000,
    },
    {
      monthKey: '2026-12',
      totalAssets: 52830000,
      totalLiabilities: 2400000,
      netWorth: 50430000,
    },
  ];

  const wealthLogs: WealthBalanceLog[] = [
    {
      id: 'wlog-1',
      accountId: 'acc-stocks',
      accountName: 'IDX Blue-Chip Stocks & Index',
      previousBalance: 19400000,
      newBalance: 21750000,
      delta: 2350000,
      reason: 'November surplus investment allocation + market gain',
      monthKey: '2026-11',
      createdAt: '2026-12-01T10:15:00+07:00',
    },
    {
      id: 'wlog-2',
      accountId: 'acc-emergency',
      accountName: 'Emergency Fund (RDPU)',
      previousBalance: 13650000,
      newBalance: 14500000,
      delta: 850000,
      reason: 'Monthly savings transfer (25% rule)',
      monthKey: '2026-11',
      createdAt: '2026-12-01T10:16:00+07:00',
    },
    {
      id: 'wlog-3',
      accountId: 'acc-liability',
      accountName: 'Laptop 0% Installment',
      previousBalance: 3200000,
      newBalance: 2400000,
      delta: -800000,
      reason: 'Scheduled installment payment 9/12',
      monthKey: '2026-12',
      createdAt: '2026-12-25T09:00:00+07:00',
    },
    {
      id: 'wlog-4',
      accountId: 'acc-gold',
      accountName: 'Digital Gold Reserve',
      previousBalance: 6500000,
      newBalance: 6850000,
      delta: 350000,
      reason: 'Gold price appreciation update',
      monthKey: '2026-12',
      createdAt: '2026-12-28T11:20:00+07:00',
    },
  ];

  return {
    version: 1,
    incomes,
    expenses,
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    allocationRule: {
      investPercentFromFixedSavings: 75,
      savingsPercentFromFixedSavings: 25,
      additionalIncomeTarget: 'invest',
      monthlyBudgetCap: 4500000,
      autoCarryFixedIncome: false,
    },
    wealthAccounts,
    wealthSnapshots,
    wealthLogs,
    realizedMonths: [
      {
        monthKey: '2026-11',
        investAmount: 3340000,
        savingsAmount: 785000,
        investAccountId: 'acc-stocks',
        savingsAccountId: 'acc-emergency',
        realizedAt: '2026-12-01T10:16:00+07:00',
      },
    ],
    autoCarriedMonths: [],
  };
}

export function createEmptyState(): MonetraState {
  return {
    version: 1,
    incomes: [],
    expenses: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    allocationRule: {
      investPercentFromFixedSavings: 75,
      savingsPercentFromFixedSavings: 25,
      additionalIncomeTarget: 'invest',
      monthlyBudgetCap: 0,
      autoCarryFixedIncome: false,
    },
    wealthAccounts: [],
    wealthSnapshots: [],
    wealthLogs: [],
    realizedMonths: [],
    autoCarriedMonths: [],
  };
}
