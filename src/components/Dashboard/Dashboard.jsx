import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  FiTrendingUp, FiTrendingDown, FiDollarSign, FiActivity, FiZap,
  FiArrowUpRight, FiArrowDownLeft,
} from 'react-icons/fi';
import { startOfMonth, endOfMonth, subMonths, isWithinInterval, parseISO, getDate, getDaysInMonth } from 'date-fns';
import AnimatedNumber from '../UI/AnimatedNumber';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import { useData } from '../../context/DataContext';
import {
  formatCurrency, getMonthTransactions, calculateTotals,
  groupByCategory, getDailyTotals, calculateWalletBalance,
} from '../../utils/helpers';
import { getCategoryById } from '../../utils/categories';
import { getWalletType } from '../../utils/walletTypes';
import { useNavigate } from 'react-router-dom';
import Heatmap from '../UI/Heatmap';
import NetWorthChart from '../UI/NetWorthChart';
import MonthRecap from './MonthRecap';
import StreakTracker from './StreakTracker';

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.4, ease: 'easeOut' },
  }),
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { transactions, settings, wallets, customCategories } = useData();
  const currency = settings.currency || 'USD';

  const walletData = useMemo(() => {
    return wallets.map((w) => ({
      ...w,
      balance: calculateWalletBalance(w, transactions),
    }));
  }, [wallets, transactions]);

  const monthTx = useMemo(() => getMonthTransactions(transactions), [transactions]);
  const totals = useMemo(() => calculateTotals(monthTx), [monthTx]);
  const totalBalance = useMemo(
    () => walletData.reduce((sum, w) => sum + w.balance, 0),
    [walletData]
  );

  // Receivable = money you lent out that hasn't come back yet:
  //   "Loan Given" minus "Loan Repaid to Me".
  // Payable = money you borrowed that you haven't paid back yet:
  //   "Loan Received" minus "Loan Repayment".
  const { receivable, payable } = useMemo(() => {
    let given = 0, repaidToMe = 0, borrowed = 0, repaidByMe = 0;
    transactions.forEach((t) => {
      if (t.category === 'loan_given') given += t.amount;
      else if (t.category === 'debt_repaid') repaidToMe += t.amount;
      else if (t.category === 'loan_received') borrowed += t.amount;
      else if (t.category === 'loan_debt') repaidByMe += t.amount;
    });
    return { receivable: given - repaidToMe, payable: borrowed - repaidByMe };
  }, [transactions]);

  const dailyData = useMemo(() => getDailyTotals(transactions, 14), [transactions]);

  const forecast = useMemo(() => {
    const today = new Date();
    const dayOfMonth = getDate(today);
    const totalDays = getDaysInMonth(today);
    if (dayOfMonth < 2 || totals.expense === 0) return null;
    const dailyRate = totals.expense / dayOfMonth;
    const projected = dailyRate * totalDays;

    const lastMonthDate = subMonths(today, 1);
    const lastMonthStart = startOfMonth(lastMonthDate);
    const lastMonthEnd = endOfMonth(lastMonthDate);
    const lastMonthExpense = transactions
      .filter((t) => t.type === 'expense')
      .filter((t) => isWithinInterval(parseISO(t.date), { start: lastMonthStart, end: lastMonthEnd }))
      .reduce((sum, t) => sum + t.amount, 0);

    let trend = null;
    if (lastMonthExpense > 0) {
      const diff = ((projected - lastMonthExpense) / lastMonthExpense) * 100;
      trend = { diff, lastMonthExpense };
    }

    return { projected, trend, dayOfMonth, totalDays };
  }, [transactions, totals.expense]);

  const expensesByCategory = useMemo(() => {
    const expenses = monthTx.filter((t) => t.type === 'expense');
    const grouped = groupByCategory(expenses);
    return Object.entries(grouped)
      .map(([catId, data]) => {
        const cat = getCategoryById(catId, customCategories);
        return { name: cat.name, value: data.total, color: cat.color };
      })
      .sort((a, b) => b.value - a.value);
  }, [monthTx]);

  const recentTx = transactions.slice(0, 8);

  const summaryCards = [
    {
      label: 'Total Balance',
      value: totalBalance,
      icon: FiDollarSign,
      color: '#00f0ff',
      gradient: 'linear-gradient(135deg, rgba(0,240,255,0.12), rgba(0,128,255,0.06))',
    },
    {
      label: 'Monthly Income',
      value: totals.income,
      icon: FiTrendingUp,
      color: '#00ff88',
      gradient: 'linear-gradient(135deg, rgba(0,255,136,0.12), rgba(0,200,100,0.06))',
    },
    {
      label: 'Monthly Expenses',
      value: totals.expense,
      icon: FiTrendingDown,
      color: '#ff6b6b',
      gradient: 'linear-gradient(135deg, rgba(255,107,107,0.12), rgba(255,50,50,0.06))',
    },
    {
      label: 'Monthly Net',
      value: totals.balance,
      icon: FiActivity,
      color: totals.balance >= 0 ? '#00ff88' : '#ff6b6b',
      gradient:
        totals.balance >= 0
          ? 'linear-gradient(135deg, rgba(0,255,136,0.12), rgba(0,200,100,0.06))'
          : 'linear-gradient(135deg, rgba(255,107,107,0.12), rgba(255,50,50,0.06))',
    },
  ];

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload) return null;
    return (
      <div className="chart-tooltip">
        <p className="text-text-secondary m-0 mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }}>
            {p.name}: {formatCurrency(p.value, currency)}
          </p>
        ))}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <MonthRecap />
      {forecast && (
        <motion.div
          className="glass-card p-4 flex items-center gap-3 max-md:flex-col max-md:items-start max-md:gap-2"
          style={{ background: 'linear-gradient(135deg, rgba(0,240,255,0.05), rgba(168,85,247,0.05))', borderColor: 'rgba(0,240,255,0.15)' }}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="w-10 h-10 rounded-xl bg-neon-cyan/15 flex items-center justify-center text-neon-cyan text-[1.05rem] shrink-0">
            <FiZap />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-text-primary text-[0.88rem] font-semibold block">
              Projected month-end spend: <span className="text-neon-cyan font-bold">{formatCurrency(forecast.projected, currency)}</span>
            </span>
            <span className="text-text-muted text-[0.75rem]">
              Based on {forecast.dayOfMonth}/{forecast.totalDays} days at your current pace
              {forecast.trend && (
                <>
                  {' · '}
                  <span className={forecast.trend.diff >= 0 ? 'text-neon-red font-semibold' : 'text-neon-green font-semibold'}>
                    {forecast.trend.diff >= 0 ? '+' : ''}{forecast.trend.diff.toFixed(0)}%
                  </span>
                  {' vs last month '}
                  <span className="text-text-link">({formatCurrency(forecast.trend.lastMonthExpense, currency)})</span>
                </>
              )}
            </span>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-4 gap-4 max-lg:grid-cols-1">
        {summaryCards.map((card, i) => (
          <motion.div
            key={card.label}
            className="dash-card border rounded-[18px] p-5 max-lg:p-3.5 flex items-center gap-3.5 transition-all duration-200"
            style={{ background: card.gradient, borderColor: `${card.color}15` }}
            custom={i}
            variants={cardVariants}
            initial="hidden"
            animate="visible"
          >
            <div className="w-[46px] h-[46px] rounded-[14px] bg-white-4 flex items-center justify-center text-[1.3rem] shrink-0" style={{ color: card.color }}>
              <card.icon />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[#777] text-[0.75rem] uppercase tracking-[0.5px] mb-1">{card.label}</span>
              <AnimatedNumber
                value={card.value}
                currency={currency}
                className="text-[1.2rem] font-bold whitespace-nowrap overflow-hidden text-ellipsis max-[480px]:text-[1.05rem]"
                style={{ color: card.color }}
              />
            </div>
          </motion.div>
        ))}
      </div>

      {(receivable !== 0 || payable !== 0) && (
        <div className="grid grid-cols-3 gap-4 max-md:grid-cols-1">
          {[
            {
              label: 'Receivable (Lent Out)',
              sub: 'Money others owe you',
              value: receivable,
              icon: FiArrowDownLeft,
              color: '#00ff88',
              gradient: 'linear-gradient(135deg, rgba(0,255,136,0.1), rgba(0,200,100,0.04))',
            },
            {
              label: 'Payable (You Owe)',
              sub: 'Money you owe others',
              value: payable,
              icon: FiArrowUpRight,
              color: '#ff6b6b',
              gradient: 'linear-gradient(135deg, rgba(255,107,107,0.1), rgba(255,50,50,0.04))',
            },
            {
              label: 'Net Worth (incl. debts)',
              sub: 'Balance + receivable − payable',
              value: totalBalance + receivable - payable,
              icon: FiDollarSign,
              color: '#00f0ff',
              gradient: 'linear-gradient(135deg, rgba(0,240,255,0.1), rgba(0,128,255,0.04))',
            },
          ].map((card, i) => (
            <motion.div
              key={card.label}
              className="border rounded-[18px] p-5 max-lg:p-3.5 flex items-center gap-3.5 cursor-pointer transition-all duration-200 hover:scale-[1.01]"
              style={{ background: card.gradient, borderColor: `${card.color}20` }}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28 + i * 0.06 }}
              onClick={() => navigate('/debts')}
            >
              <div className="w-[46px] h-[46px] rounded-[14px] bg-white-4 flex items-center justify-center text-[1.3rem] shrink-0" style={{ color: card.color }}>
                <card.icon />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[#777] text-[0.75rem] uppercase tracking-[0.5px] mb-1">{card.label}</span>
                <AnimatedNumber
                  value={card.value}
                  currency={currency}
                  className="text-[1.2rem] font-bold whitespace-nowrap overflow-hidden text-ellipsis max-[480px]:text-[1.05rem]"
                  style={{ color: card.color }}
                />
                <span className="text-text-muted text-[0.68rem] mt-0.5">{card.sub}</span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-[1.4fr_1fr] gap-5 max-lg:grid-cols-1">
        <motion.div
          className="glass-card p-[22px]"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h3 className="text-[#c0c0c0] text-[0.95rem] font-semibold mb-[18px]">Income vs Expenses (14 Days)</h3>
          {dailyData.some((d) => d.income > 0 || d.expense > 0) ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={dailyData}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00ff88" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#00ff88" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff6b6b" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#ff6b6b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" stroke="#444" fontSize={11} tickLine={false} />
                <YAxis stroke="#444" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="income"
                  stroke="#00ff88"
                  fill="url(#incomeGrad)"
                  strokeWidth={2}
                  name="Income"
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  stroke="#ff6b6b"
                  fill="url(#expenseGrad)"
                  strokeWidth={2}
                  name="Expense"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-text-muted text-center py-10 px-5 text-[0.88rem]">No data yet. Add transactions to see charts.</div>
          )}
        </motion.div>

        <motion.div
          className="glass-card p-[22px]"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <h3 className="text-[#c0c0c0] text-[0.95rem] font-semibold mb-[18px]">Expense Breakdown</h3>
          {expensesByCategory.length > 0 ? (
            <div className="flex flex-col items-center">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={expensesByCategory}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    dataKey="value"
                    strokeWidth={2}
                    stroke="#0a0a14"
                  >
                    {expensesByCategory.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => formatCurrency(val, currency)}
                    contentStyle={{
                      background: '#1a1a2e',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '10px',
                      color: '#e0e0e0',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-2 w-full mt-2">
                {expensesByCategory.slice(0, 5).map((cat) => (
                  <div key={cat.name} className="flex items-center gap-2 text-[0.8rem]">
                    <span className="w-2.5 h-2.5 rounded-[3px] shrink-0" style={{ background: cat.color }} />
                    <span className="text-text-link flex-1">{cat.name}</span>
                    <span className="text-[#ccc] font-semibold">
                      {formatCurrency(cat.value, currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-text-muted text-center py-10 px-5 text-[0.88rem]">No expenses this month.</div>
          )}
        </motion.div>
      </div>

      <motion.div
        className="glass-card p-[22px]"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.55 }}
      >
        <h3 className="text-[#c0c0c0] text-[0.95rem] font-semibold mb-[18px]">Spending Heatmap (Last 12 Months)</h3>
        <Heatmap transactions={transactions} customCategories={customCategories} currency={currency} days={365} cellSize={12} gap={3} />
      </motion.div>

      <StreakTracker />

      <NetWorthChart defaultDays={90} height={240} />

      {walletData.length > 0 && (
        <motion.div
          className="glass-card p-[22px]"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.58 }}
        >
          <h3 className="text-[#c0c0c0] text-[0.95rem] font-semibold mb-[18px]">My Wallets</h3>
          <div className="grid grid-cols-3 gap-3 max-lg:grid-cols-2 max-md:grid-cols-1">
            {walletData.map((w) => {
              const wt = getWalletType(w.type);
              const Icon = wt.icon;
              return (
                <div
                  key={w.id}
                  onClick={() => navigate(`/wallets/${w.id}`)}
                  className="flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer hover:scale-[1.02] transition-transform duration-150"
                  style={{ background: `${wt.color}08`, borderColor: `${wt.color}20` }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0"
                    style={{ background: `${wt.color}18`, color: wt.color }}
                  >
                    <Icon />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-text-primary text-[0.82rem] font-semibold truncate">{w.name}</span>
                    <AnimatedNumber
                      value={w.balance}
                      currency={currency}
                      className="font-bold text-[0.95rem]"
                      style={{ color: w.balance >= 0 ? wt.color : '#ff6b6b' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      <motion.div
        className="glass-card p-[22px]"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <h3 className="text-[#c0c0c0] text-[0.95rem] font-semibold mb-[18px]">Recent Transactions</h3>
        {recentTx.length > 0 ? (
          <div className="flex flex-col gap-1">
            {recentTx.map((tx) => {
              const cat = getCategoryById(tx.category, customCategories);
              const CatIcon = cat.icon;
              return (
                <div key={tx.id} className="flex items-center gap-3 p-3 rounded-xl transition-colors duration-200 hover:bg-white-2">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0" style={{ background: `${cat.color}18`, color: cat.color }}>
                    <CatIcon />
                  </div>
                  <div className="flex-1 flex flex-col min-w-0">
                    <span className="text-[#d0d0d0] text-[0.88rem] font-medium whitespace-nowrap overflow-hidden text-ellipsis">{tx.description || cat.name}</span>
                    <span className="text-text-muted text-[0.72rem] mt-0.5">{cat.name}</span>
                  </div>
                  <span
                    className={`font-bold text-[0.9rem] whitespace-nowrap ${tx.type === 'income' ? 'text-neon-green' : 'text-neon-red'}`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-text-muted text-center py-10 px-5 text-[0.88rem]">No transactions yet. Start tracking!</div>
        )}
      </motion.div>
    </div>
  );
}
