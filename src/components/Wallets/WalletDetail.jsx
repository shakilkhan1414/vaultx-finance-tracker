import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiArrowLeft, FiArrowDownLeft, FiArrowUpRight, FiEdit2, FiZap,
  FiTrendingUp, FiTrendingDown, FiRepeat,
} from 'react-icons/fi';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Legend,
} from 'recharts';
import {
  format, parseISO, startOfMonth, endOfMonth, subMonths,
  isWithinInterval, eachMonthOfInterval,
} from 'date-fns';
import { useData } from '../../context/DataContext';
import { getWalletType } from '../../utils/walletTypes';
import { getCategoryById } from '../../utils/categories';
import { formatCurrency, formatDate, calculateWalletBalance } from '../../utils/helpers';
import AnimatedNumber from '../UI/AnimatedNumber';
import Modal from '../UI/Modal';
import WalletForm from './WalletForm';

const TRANSFER_CATEGORY = { id: 'transfer', name: 'Transfer', color: '#00f0ff', icon: FiRepeat };

export default function WalletDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { wallets, transactions, settings, customCategories } = useData();
  const currency = settings.currency || 'USD';
  const [showEdit, setShowEdit] = useState(false);

  const wallet = useMemo(() => wallets.find((w) => w.id === id), [wallets, id]);

  const walletTx = useMemo(
    () =>
      transactions
        .filter((t) => t.walletId === id)
        .sort((a, b) => (b.date + (b.createdAt || '')).localeCompare(a.date + (a.createdAt || ''))),
    [transactions, id]
  );

  const balance = useMemo(() => (wallet ? calculateWalletBalance(wallet, transactions) : 0), [wallet, transactions]);

  const stats = useMemo(() => {
    let income = 0, expense = 0, transferIn = 0, transferOut = 0;
    walletTx.forEach((t) => {
      if (t.type === 'income') income += t.amount;
      else if (t.type === 'expense') expense += t.amount;
      else if (t.type === 'transfer_in') transferIn += t.amount;
      else if (t.type === 'transfer_out') transferOut += t.amount;
    });
    return { income, expense, transferIn, transferOut, net: income - expense + transferIn - transferOut };
  }, [walletTx]);

  const monthlyFlow = useMemo(() => {
    if (!wallet) return [];
    const today = new Date();
    const start = subMonths(today, 5);
    const months = eachMonthOfInterval({ start, end: today });
    return months.map((m) => {
      const mStart = startOfMonth(m);
      const mEnd = endOfMonth(m);
      let income = 0, expense = 0;
      walletTx.forEach((t) => {
        const d = parseISO(t.date);
        if (!isWithinInterval(d, { start: mStart, end: mEnd })) return;
        if (t.type === 'income' || t.type === 'transfer_in') income += t.amount;
        else if (t.type === 'expense' || t.type === 'transfer_out') expense += t.amount;
      });
      return {
        month: format(m, 'MMM'),
        income,
        expense,
        net: income - expense,
      };
    });
  }, [walletTx, wallet]);

  const balanceTrend = useMemo(() => {
    if (!wallet) return [];
    const sorted = [...walletTx].sort((a, b) =>
      (a.date + (a.createdAt || '')).localeCompare(b.date + (b.createdAt || ''))
    );
    let running = wallet.initialBalance || 0;
    const points = [
      { label: 'Start', balance: running },
    ];
    const dailyMap = {};
    sorted.forEach((t) => {
      let delta = 0;
      if (t.type === 'income' || t.type === 'transfer_in') delta = t.amount;
      else if (t.type === 'expense' || t.type === 'transfer_out') delta = -t.amount;
      running += delta;
      dailyMap[t.date] = running;
    });
    const dates = Object.keys(dailyMap).sort();
    dates.forEach((date) => {
      points.push({ label: format(parseISO(date), 'MMM dd'), balance: dailyMap[date] });
    });
    if (points.length === 1) {
      points.push({ label: 'Today', balance: running });
    }
    if (points.length > 60) {
      const step = Math.ceil(points.length / 60);
      return points.filter((_, i) => i % step === 0 || i === points.length - 1);
    }
    return points;
  }, [walletTx, wallet]);

  if (!wallet) {
    return (
      <div className="glass-card p-10 text-center">
        <p className="text-text-primary text-[1rem] mb-2">Wallet not found</p>
        <button
          onClick={() => navigate('/wallets')}
          className="text-neon-cyan text-[0.85rem] hover:underline"
        >
          ← Back to wallets
        </button>
      </div>
    );
  }

  const wt = getWalletType(wallet.type);
  const Icon = wt.icon;

  const ChartTooltip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;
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

  const summaryCards = [
    {
      label: 'Income',
      value: stats.income,
      icon: FiArrowDownLeft,
      color: '#00ff88',
    },
    {
      label: 'Expenses',
      value: stats.expense,
      icon: FiArrowUpRight,
      color: '#ff6b6b',
    },
    {
      label: 'Transfers In',
      value: stats.transferIn,
      icon: FiTrendingUp,
      color: '#00f0ff',
    },
    {
      label: 'Transfers Out',
      value: stats.transferOut,
      icon: FiTrendingDown,
      color: '#a855f7',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <button
        onClick={() => navigate('/wallets')}
        className="flex items-center gap-2 text-text-link text-[0.85rem] hover:text-neon-cyan transition-colors duration-200 self-start bg-transparent"
      >
        <FiArrowLeft /> Back to wallets
      </button>

      <div
        className="glass-card p-6 relative overflow-hidden"
        style={{ borderColor: `${wt.color}30` }}
      >
        <div
          className="absolute -right-16 -top-16 w-56 h-56 rounded-full opacity-10 blur-3xl"
          style={{ background: wt.color }}
        />
        <div className="relative flex items-center justify-between gap-4 max-md:flex-col max-md:items-start">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-[1.5rem] shrink-0"
              style={{ background: `${wt.color}20`, color: wt.color }}
            >
              <Icon />
            </div>
            <div>
              <h2 className="text-text-primary text-[1.4rem] max-[480px]:text-[1.15rem] font-bold flex items-center gap-2">
                {wallet.name}
                {wallet.isDefault && (
                  <span className="text-text-muted text-[0.7rem] font-normal px-2 py-0.5 rounded-md bg-white-4">
                    Default
                  </span>
                )}
              </h2>
              <p className="text-text-muted text-[0.82rem] mt-0.5">{wt.name} · {walletTx.length} transactions</p>
            </div>
          </div>
          <div className="flex items-center gap-3 max-md:w-full max-md:justify-between">
            <div className="text-right max-md:text-left">
              <span className="block text-text-muted text-[0.7rem] uppercase tracking-[0.5px] mb-1">Current Balance</span>
              <AnimatedNumber
                value={balance}
                currency={currency}
                className="text-[1.8rem] max-[480px]:text-[1.4rem] font-bold"
                style={{ color: balance >= 0 ? wt.color : '#ff6b6b' }}
              />
            </div>
            <button
              className="w-10 h-10 flex items-center justify-center rounded-xl bg-white-4 border border-white-8 text-[#42a5f5] hover:bg-[rgba(66,165,245,0.12)] transition-all duration-200"
              onClick={() => setShowEdit(true)}
              aria-label="Edit wallet"
            >
              <FiEdit2 />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 max-[480px]:grid-cols-1 gap-3 mt-5 pt-5 border-t border-white-5 text-[0.82rem]">
          <div className="flex items-center justify-between">
            <span className="text-text-muted">Initial Balance</span>
            <span className="text-text-primary font-semibold">{formatCurrency(wallet.initialBalance || 0, currency)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-text-muted">Net Activity</span>
            <span className={`font-semibold ${stats.net >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
              {stats.net >= 0 ? '+' : ''}{formatCurrency(stats.net, currency)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3.5 max-lg:grid-cols-2 max-[480px]:grid-cols-1">
        {summaryCards.map((card, i) => (
          <motion.div
            key={card.label}
            className="glass-card p-4 flex items-center gap-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[1.05rem] shrink-0"
              style={{ background: `${card.color}18`, color: card.color }}
            >
              <card.icon />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-text-muted text-[0.7rem] uppercase tracking-[0.5px] mb-0.5">{card.label}</span>
              <AnimatedNumber
                value={card.value}
                currency={currency}
                className="text-[1.05rem] font-bold whitespace-nowrap overflow-hidden text-ellipsis"
                style={{ color: card.color }}
              />
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-5 max-lg:grid-cols-1">
        <div className="glass-card p-[22px]">
          <h3 className="text-[#c0c0c0] text-[0.92rem] font-semibold mb-[18px]">Balance Trend</h3>
          {balanceTrend.length > 1 ? (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={balanceTrend}>
                <defs>
                  <linearGradient id={`bal-${id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={wt.color} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={wt.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="label" stroke="#444" fontSize={10} tickLine={false} interval="preserveStartEnd" />
                <YAxis stroke="#444" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="balance"
                  stroke={wt.color}
                  strokeWidth={2.5}
                  fill={`url(#bal-${id})`}
                  name="Balance"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-text-muted text-center py-10 text-[0.85rem]">Not enough data yet</div>
          )}
        </div>

        <div className="glass-card p-[22px]">
          <h3 className="text-[#c0c0c0] text-[0.92rem] font-semibold mb-[18px]">Monthly Cash Flow (6 mo)</h3>
          {monthlyFlow.some((m) => m.income > 0 || m.expense > 0) ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={monthlyFlow}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="month" stroke="#444" fontSize={11} tickLine={false} />
                <YAxis stroke="#444" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
                <Bar dataKey="income" fill="#00ff88" radius={[4, 4, 0, 0]} name="In" />
                <Bar dataKey="expense" fill="#ff6b6b" radius={[4, 4, 0, 0]} name="Out" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-text-muted text-center py-10 text-[0.85rem]">No activity yet</div>
          )}
        </div>
      </div>

      <div className="glass-card p-[22px]">
        <div className="flex items-center justify-between mb-4 gap-3 max-md:flex-col max-md:items-start">
          <h3 className="text-[#c0c0c0] text-[0.95rem] font-semibold">Transaction History</h3>
          <span className="text-text-muted text-[0.78rem]">{walletTx.length} total</span>
        </div>

        {walletTx.length === 0 ? (
          <div className="text-text-muted text-center py-10 text-[0.85rem]">
            <FiZap className="text-[1.5rem] mx-auto mb-2 opacity-50" />
            No transactions in this wallet yet
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 max-h-[600px] overflow-y-auto pr-1">
            {walletTx.map((tx) => {
              const isTransfer = tx.type === 'transfer_in' || tx.type === 'transfer_out';
              const cat = isTransfer ? TRANSFER_CATEGORY : getCategoryById(tx.category, customCategories);
              const CatIcon = cat.icon;
              const isIncomeLike = tx.type === 'income' || tx.type === 'transfer_in';
              const sign = isTransfer ? (tx.type === 'transfer_in' ? '+' : '-') : (tx.type === 'income' ? '+' : '-');
              const otherWalletId = tx.transferTo || tx.transferFrom;
              const otherWallet = otherWalletId ? wallets.find((w) => w.id === otherWalletId) : null;
              return (
                <div key={tx.id} className="flex items-center gap-3 p-3 rounded-xl bg-white-2 hover:bg-white-3 transition-colors duration-150">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0"
                    style={{ background: `${cat.color}18`, color: cat.color }}
                  >
                    <CatIcon />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-text-primary text-[0.88rem] font-medium block whitespace-nowrap overflow-hidden text-ellipsis">
                      {tx.description || cat.name}
                    </span>
                    <span className="text-text-muted text-[0.72rem] flex items-center gap-1.5 flex-wrap">
                      <span>{cat.name}</span>
                      <span>·</span>
                      <span>{formatDate(tx.date)}</span>
                      {otherWallet && (
                        <>
                          <span>·</span>
                          <span className="text-neon-cyan">
                            {tx.type === 'transfer_in' ? `from ${otherWallet.name}` : `to ${otherWallet.name}`}
                          </span>
                        </>
                      )}
                    </span>
                  </div>
                  <span className={`font-bold text-[0.92rem] whitespace-nowrap tabular-nums ${isTransfer ? 'text-neon-cyan' : isIncomeLike ? 'text-neon-green' : 'text-neon-red'}`}>
                    {sign}{formatCurrency(tx.amount, currency)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={showEdit}
        onClose={() => setShowEdit(false)}
        title="Edit Wallet"
      >
        <WalletForm onClose={() => setShowEdit(false)} editData={wallet} />
      </Modal>
    </div>
  );
}
