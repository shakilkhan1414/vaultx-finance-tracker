<div align="center">

<img src=".github/assets/banner.svg" width="100%" alt="VaultX: offline-first personal finance tracker"/>

<br/>

<img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19"/>
<img src="https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite 8"/>
<img src="https://img.shields.io/badge/Tailwind-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4"/>
<img src="https://img.shields.io/badge/IndexedDB-Dexie%204-1f6feb?style=flat-square" alt="Dexie"/>
<img src="https://img.shields.io/badge/Charts-Recharts%203-22b5bf?style=flat-square" alt="Recharts"/>
<img src="https://img.shields.io/badge/Motion-Framer-0055FF?style=flat-square&logo=framer&logoColor=white" alt="Framer Motion"/>

</div>

**VaultX** is a personal finance tracker that runs **entirely in your browser**. It has no backend and no sign-up server: every transaction, wallet and setting is stored locally in **IndexedDB**. Several people can share one device, each with their own **PIN-protected profile**.

## ✨ Features

<table>
<tr><td valign="top" width="50%">

**💸 Money tracking**
- Income, expenses and **transfers between wallets**
- Wallet types: cash, bank, credit card, mobile wallet, savings
- Per-wallet balance trend and monthly-flow charts
- **Debts & loans** per contact: lent, borrowed and repaid, with running balances
- Delete with **Undo**

**📊 Insights**
- Dashboard with daily cash flow and spending by category
- **Net-worth timeline**
- **Spending heatmap**: a GitHub-style yearly grid
- **No-spend streaks** per category
- Monthly recap of the previous month
- Reports by week, month, last 30 days and all time
- Calendar view of transactions by day

</td><td valign="top" width="50%">

**🔐 Profiles & privacy**
- Multiple local profiles with a 4-digit PIN
- **Auto-lock** after 5 minutes idle; the session expires after 1 hour
- Change PIN, edit profile, upload an avatar (compressed on the device)

**⚙️ Power-user extras**
- **Global search** across transactions, wallets, contacts and categories
- Custom categories with an icon and colour picker
- 8 currencies (USD, EUR, GBP, INR, BDT, JPY, CAD, AUD)
- **JSON export / import** for backups
- Sound effects made with the Web Audio API
- Mobile-friendly: pull-to-refresh, floating add button, slide-out sidebar

</td></tr>
</table>

## 🏗️ How it works

```mermaid
flowchart LR
  UI[React pages · lazy-loaded] --> A[AuthContext<br/>PIN · lock · session]
  UI --> D[DataContext<br/>transactions · wallets · categories]
  UI --> T[ToastContext]
  D --> DX[(Dexie / IndexedDB<br/>VaultXDB)]
  A --> DX
  D --> CH[Recharts]
```

- **Offline-first:** Dexie keeps the data in IndexedDB, and versioned schema migrations upgrade existing data in place
- **State:** React Context for auth, data and toasts; no external store
- **Performance:** route-level code splitting with `React.lazy` and `Suspense`
- **Deploy-ready:** `public/.htaccess` handles the SPA fallback and caching on Apache / cPanel

## 🚀 Getting started

```bash
git clone https://github.com/shakilkhan1414/vaultx-finance-tracker.git
cd vaultx-finance-tracker
npm install
npm run dev        # http://localhost:5173
```

No environment variables or database are needed. Open the app, create a profile with a PIN and start tracking.

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

## 📁 Project structure

```
src/
├── components/
│   ├── Dashboard/      # charts, heatmap, streaks, monthly recap
│   ├── Transactions/   # list, filters, form (income/expense/transfer)
│   ├── Wallets/        # wallet list, detail charts
│   ├── Debts/  Reports/  Calendar/  Categories/  Settings/
│   ├── Auth/           # profiles & PIN entry
│   └── UI/             # global search, PIN input, animated numbers …
├── context/            # AuthContext, DataContext, ToastContext
└── utils/              # Dexie schema, storage, helpers, sounds
```

## 🗺️ Roadmap

- [ ] Monthly budgets (data layer ready, UI pending)
- [ ] Stronger PIN hashing (Web Crypto PBKDF2)
- [ ] Optional encrypted cloud sync
- [ ] PWA install and offline caching

<div align="center">
<br/>

Built by **[MD Shakil Khan](https://github.com/shakilkhan1414)** · [Portfolio](https://shakildev.com) · [LinkedIn](https://www.linkedin.com/in/shakilkhan19/)

</div>
