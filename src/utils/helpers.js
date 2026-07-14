import { format, subDays, startOfMonth, endOfMonth, isWithinInterval, parseISO, startOfWeek, endOfWeek } from 'date-fns';

export const formatCurrency = (amount, currency = 'USD') => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (dateStr) => {
  return format(parseISO(dateStr), 'MMM dd, yyyy');
};

export const formatDateShort = (dateStr) => {
  return format(parseISO(dateStr), 'MMM dd');
};

export const hashPin = (pin) => {
  let hash = 0;
  const str = pin + 'vaultx_salt_2050';
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
};

export const getMonthTransactions = (transactions, date = new Date()) => {
  const start = startOfMonth(date);
  const end = endOfMonth(date);
  return transactions.filter((t) => {
    const tDate = parseISO(t.date);
    return isWithinInterval(tDate, { start, end });
  });
};

export const getWeekTransactions = (transactions, date = new Date()) => {
  const start = startOfWeek(date, { weekStartsOn: 1 });
  const end = endOfWeek(date, { weekStartsOn: 1 });
  return transactions.filter((t) => {
    const tDate = parseISO(t.date);
    return isWithinInterval(tDate, { start, end });
  });
};

export const getLast30DaysTransactions = (transactions) => {
  const start = subDays(new Date(), 30);
  return transactions.filter((t) => parseISO(t.date) >= start);
};

export const calculateTotals = (transactions) => {
  const income = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const expense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  return { income, expense, balance: income - expense };
};

export const groupByCategory = (transactions) => {
  const groups = {};
  transactions.forEach((t) => {
    if (!groups[t.category]) {
      groups[t.category] = { total: 0, count: 0, transactions: [] };
    }
    groups[t.category].total += t.amount;
    groups[t.category].count += 1;
    groups[t.category].transactions.push(t);
  });
  return groups;
};

export const getDailyTotals = (transactions, days = 30) => {
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = subDays(new Date(), i);
    const dateStr = format(date, 'yyyy-MM-dd');
    const label = format(date, 'MMM dd');
    const dayTransactions = transactions.filter((t) => t.date === dateStr);
    const income = dayTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const expense = dayTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    result.push({ date: label, income, expense });
  }
  return result;
};

export const getNetWorthTimeline = (wallets, transactions, days = 180) => {
  if (!wallets.length) return [];
  const baseInitial = wallets.reduce((s, w) => s + (w.initialBalance || 0), 0);
  const today = new Date();
  const start = subDays(today, days - 1);
  const sortedTx = [...transactions].sort((a, b) =>
    (a.date + (a.createdAt || '')).localeCompare(b.date + (b.createdAt || ''))
  );

  let netWorth = baseInitial;
  sortedTx
    .filter((t) => parseISO(t.date) < start)
    .forEach((t) => {
      if (t.type === 'income' || t.type === 'transfer_in') netWorth += t.amount;
      else if (t.type === 'expense' || t.type === 'transfer_out') netWorth -= t.amount;
    });

  const dailyChange = {};
  sortedTx.forEach((t) => {
    const d = parseISO(t.date);
    if (d < start) return;
    if (!dailyChange[t.date]) dailyChange[t.date] = 0;
    if (t.type === 'income' || t.type === 'transfer_in') dailyChange[t.date] += t.amount;
    else if (t.type === 'expense' || t.type === 'transfer_out') dailyChange[t.date] -= t.amount;
  });

  const result = [];
  for (let i = 0; i < days; i++) {
    const date = subDays(today, days - 1 - i);
    const dateStr = format(date, 'yyyy-MM-dd');
    if (dailyChange[dateStr]) netWorth += dailyChange[dateStr];
    result.push({
      date: format(date, 'MMM dd'),
      fullDate: dateStr,
      netWorth: Math.round(netWorth * 100) / 100,
    });
  }
  return result;
};

export const calculateWalletBalance = (wallet, transactions) => {
  const walletTx = transactions.filter((t) => t.walletId === wallet.id);
  let balance = wallet.initialBalance || 0;
  walletTx.forEach((t) => {
    if (t.type === 'income') balance += t.amount;
    else if (t.type === 'expense') balance -= t.amount;
    else if (t.type === 'transfer_in') balance += t.amount;
    else if (t.type === 'transfer_out') balance -= t.amount;
  });
  return balance;
};

export const calculateWalletMonthFlow = (wallet, transactions, date = new Date()) => {
  const monthTx = getMonthTransactions(
    transactions.filter((t) => t.walletId === wallet.id),
    date
  );
  let income = 0;
  let expense = 0;
  monthTx.forEach((t) => {
    if (t.type === 'income' || t.type === 'transfer_in') income += t.amount;
    else if (t.type === 'expense' || t.type === 'transfer_out') expense += t.amount;
  });
  return { income, expense };
};

export const getMonthlyTotals = (transactions, months = 6) => {
  const result = [];
  for (let i = months - 1; i >= 0; i--) {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    const start = startOfMonth(date);
    const end = endOfMonth(date);
    const label = format(date, 'MMM yyyy');
    const monthTx = transactions.filter((t) => {
      const tDate = parseISO(t.date);
      return isWithinInterval(tDate, { start, end });
    });
    const income = monthTx
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const expense = monthTx
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    result.push({ month: label, income, expense, net: income - expense });
  }
  return result;
};
