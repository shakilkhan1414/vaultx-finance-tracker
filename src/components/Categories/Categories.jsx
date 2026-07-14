import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiChevronLeft, FiChevronRight, FiChevronDown, FiTrendingUp,
  FiTrendingDown, FiCalendar,
} from 'react-icons/fi';
import {
  format, startOfMonth, endOfMonth, addMonths, subMonths,
  isWithinInterval, parseISO, isSameMonth,
} from 'date-fns';
import { useData } from '../../context/DataContext';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { getCategoryById } from '../../utils/categories';
import { getWalletType } from '../../utils/walletTypes';
import AnimatedNumber from '../UI/AnimatedNumber';

export default function Categories() {
  const { transactions, settings, wallets, customCategories } = useData();
  const currency = settings.currency || 'USD';
  const [type, setType] = useState('expense');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [expanded, setExpanded] = useState(null);

  const monthLabel = format(currentMonth, 'MMMM yyyy');
  const isCurrentMonth = isSameMonth(currentMonth, new Date());

  const monthTransactions = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return transactions.filter((t) => {
      if (t.type !== type) return false;
      const d = parseISO(t.date);
      return isWithinInterval(d, { start, end });
    });
  }, [transactions, type, currentMonth]);

  const previousMonthTotals = useMemo(() => {
    const prevStart = startOfMonth(subMonths(currentMonth, 1));
    const prevEnd = endOfMonth(subMonths(currentMonth, 1));
    const result = {};
    transactions.forEach((t) => {
      if (t.type !== type) return;
      const d = parseISO(t.date);
      if (!isWithinInterval(d, { start: prevStart, end: prevEnd })) return;
      result[t.category] = (result[t.category] || 0) + t.amount;
    });
    return result;
  }, [transactions, type, currentMonth]);

  const totalAmount = monthTransactions.reduce((s, t) => s + t.amount, 0);

  const categoryRows = useMemo(() => {
    const map = {};
    monthTransactions.forEach((t) => {
      if (!map[t.category]) {
        map[t.category] = { id: t.category, total: 0, count: 0, transactions: [] };
      }
      map[t.category].total += t.amount;
      map[t.category].count += 1;
      map[t.category].transactions.push(t);
    });
    return Object.values(map)
      .map((r) => {
        const cat = getCategoryById(r.id, customCategories);
        const previous = previousMonthTotals[r.id] || 0;
        let trend = null;
        if (previous > 0) {
          trend = ((r.total - previous) / previous) * 100;
        } else if (r.total > 0) {
          trend = null; // new this month
        }
        return {
          ...r,
          name: cat.name,
          color: cat.color,
          icon: cat.icon,
          percentage: totalAmount > 0 ? (r.total / totalAmount) * 100 : 0,
          previous,
          trend,
          isNew: previous === 0 && r.total > 0,
          transactions: r.transactions.sort((a, b) =>
            (b.date + (b.createdAt || '')).localeCompare(a.date + (a.createdAt || ''))
          ),
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [monthTransactions, previousMonthTotals, totalAmount]);

  const accentColor = type === 'expense' ? '#ff6b6b' : '#00ff88';
  const accentBg = type === 'expense' ? 'rgba(255,107,107,0.10)' : 'rgba(0,255,136,0.10)';
  const accentBorder = type === 'expense' ? 'rgba(255,107,107,0.20)' : 'rgba(0,255,136,0.20)';
  const TypeIcon = type === 'expense' ? FiTrendingDown : FiTrendingUp;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex bg-white-3 rounded-xl p-1 gap-1 self-start">
        <button
          onClick={() => { setType('expense'); setExpanded(null); }}
          className={`py-2 px-5 rounded-[10px] bg-transparent font-semibold text-[0.85rem] transition-all duration-200 ${type === 'expense' ? 'bg-neon-red/[0.12] !text-neon-red' : 'text-text-dim'}`}
        >
          Expenses
        </button>
        <button
          onClick={() => { setType('income'); setExpanded(null); }}
          className={`py-2 px-5 rounded-[10px] bg-transparent font-semibold text-[0.85rem] transition-all duration-200 ${type === 'income' ? 'bg-neon-green/[0.12] !text-neon-green' : 'text-text-dim'}`}
        >
          Income
        </button>
      </div>

      <div className="glass-card p-5 flex items-center justify-between gap-4 max-md:flex-col max-md:items-stretch">
        <div className="flex items-center gap-2">
          <button
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-white-4 border border-white-8 text-text-secondary hover:bg-white-6 hover:text-neon-cyan transition-all duration-200"
            onClick={() => { setCurrentMonth(subMonths(currentMonth, 1)); setExpanded(null); }}
          >
            <FiChevronLeft />
          </button>
          <div className="text-center min-w-[180px]">
            <div className="text-text-primary text-[1.1rem] font-bold">{monthLabel}</div>
            {!isCurrentMonth && (
              <button
                className="text-neon-cyan text-[0.72rem] hover:underline"
                onClick={() => { setCurrentMonth(new Date()); setExpanded(null); }}
              >
                Jump to current month
              </button>
            )}
            {isCurrentMonth && <div className="text-text-muted text-[0.72rem]">Current month</div>}
          </div>
          <button
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-white-4 border border-white-8 text-text-secondary hover:bg-white-6 hover:text-neon-cyan transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
            onClick={() => { setCurrentMonth(addMonths(currentMonth, 1)); setExpanded(null); }}
            disabled={isCurrentMonth}
          >
            <FiChevronRight />
          </button>
        </div>

        <div
          className="flex items-center gap-3 px-5 py-3 rounded-xl border max-md:w-full max-md:justify-center"
          style={{ background: accentBg, borderColor: accentBorder }}
        >
          <TypeIcon className="text-[1.2rem]" style={{ color: accentColor }} />
          <div>
            <div className="text-text-muted text-[0.7rem] uppercase tracking-[0.5px]">
              Total {type === 'expense' ? 'Spent' : 'Earned'}
            </div>
            <AnimatedNumber
              value={totalAmount}
              currency={currency}
              className="text-[1.3rem] font-bold"
              style={{ color: accentColor }}
            />
          </div>
        </div>
      </div>

      {categoryRows.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <FiCalendar className="text-text-muted text-[2rem] mx-auto mb-3" />
          <p className="text-[1rem] text-[#999] mb-1">No {type === 'expense' ? 'expenses' : 'income'} in {monthLabel}</p>
          <span className="text-text-muted text-[0.82rem]">Try a different month or add a transaction</span>
        </div>
      ) : (
        <div className="glass-card p-2 overflow-hidden">
          <div className="grid grid-cols-[1fr_auto_auto_auto] gap-3 items-center px-4 py-3 border-b border-white-5 text-text-muted text-[0.7rem] uppercase tracking-[0.5px] font-semibold max-md:grid-cols-[1fr_auto]">
            <span>Category</span>
            <span className="text-right max-md:hidden">Transactions</span>
            <span className="text-right max-md:hidden">Share</span>
            <span className="text-right">Amount</span>
          </div>

          <div className="flex flex-col">
            {categoryRows.map((row, idx) => {
              const Icon = row.icon;
              const isOpen = expanded === row.id;
              return (
                <div
                  key={row.id}
                  className="border-b border-white-3 last:border-b-0"
                >
                  <motion.button
                    onClick={() => setExpanded(isOpen ? null : row.id)}
                    className="w-full grid grid-cols-[1fr_auto_auto_auto] gap-3 items-center px-4 py-3.5 hover:bg-white-2 transition-colors duration-150 text-left max-md:grid-cols-[1fr_auto]"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.03 }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0"
                        style={{ background: `${row.color}18`, color: row.color }}
                      >
                        <Icon />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-text-primary text-[0.92rem] font-semibold truncate">
                          {row.name}
                        </span>
                        <div className="flex items-center gap-2 text-[0.7rem]">
                          {row.isNew ? (
                            <span className="text-neon-cyan font-semibold">New this month</span>
                          ) : row.trend !== null ? (
                            <span className={row.trend >= 0 ? (type === 'expense' ? 'text-neon-red' : 'text-neon-green') : (type === 'expense' ? 'text-neon-green' : 'text-neon-red')}>
                              {row.trend >= 0 ? '↑' : '↓'} {Math.abs(row.trend).toFixed(0)}% vs last month
                            </span>
                          ) : (
                            <span className="text-text-muted">No data last month</span>
                          )}
                          <span className="text-text-muted md:hidden">· {row.count} tx</span>
                        </div>
                      </div>
                    </div>
                    <span className="text-text-link text-[0.85rem] font-semibold tabular-nums text-right max-md:hidden">
                      {row.count}
                    </span>
                    <div className="flex items-center gap-2 max-md:hidden">
                      <div className="w-20 h-1.5 bg-white-4 rounded-sm overflow-hidden">
                        <div
                          className="h-full rounded-sm transition-all duration-500"
                          style={{ width: `${row.percentage}%`, background: row.color }}
                        />
                      </div>
                      <span className="text-text-link text-[0.78rem] font-medium tabular-nums w-10 text-right">
                        {row.percentage.toFixed(0)}%
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-right">
                      <span
                        className="font-bold text-[0.95rem] tabular-nums"
                        style={{ color: accentColor }}
                      >
                        {formatCurrency(row.total, currency)}
                      </span>
                      <motion.div
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <FiChevronDown className="text-text-muted text-[0.85rem]" />
                      </motion.div>
                    </div>
                  </motion.button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 pt-1 bg-white-2/50">
                          <div className="text-[0.7rem] text-text-muted uppercase tracking-[0.5px] mb-2 font-semibold">
                            {row.count} transaction{row.count !== 1 ? 's' : ''}
                          </div>
                          <div className="flex flex-col gap-1">
                            {row.transactions.map((tx) => {
                              const wallet = wallets.find((w) => w.id === tx.walletId);
                              const wt = wallet ? getWalletType(wallet.type) : null;
                              return (
                                <div
                                  key={tx.id}
                                  className="flex items-center gap-3 py-2 px-3 rounded-lg bg-white-3 hover:bg-white-4 transition-colors duration-150"
                                >
                                  <div className="flex-1 min-w-0">
                                    <span className="text-text-primary text-[0.85rem] font-medium block truncate">
                                      {tx.description || row.name}
                                    </span>
                                    <span className="text-text-muted text-[0.7rem] flex items-center gap-1.5 flex-wrap">
                                      <span>{formatDate(tx.date)}</span>
                                      {wallet && (
                                        <>
                                          <span>·</span>
                                          <span style={{ color: wt.color }}>{wallet.name}</span>
                                        </>
                                      )}
                                    </span>
                                  </div>
                                  <span
                                    className="font-bold text-[0.85rem] tabular-nums"
                                    style={{ color: accentColor }}
                                  >
                                    {formatCurrency(tx.amount, currency)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
