import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FiAward, FiTrendingUp, FiTrendingDown, FiTarget, FiX,
} from 'react-icons/fi';
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { useData } from '../../context/DataContext';
import { formatCurrency } from '../../utils/helpers';
import { getCategoryById } from '../../utils/categories';

export default function MonthRecap() {
  const { transactions, settings, updateSettings, customCategories } = useData();
  const currency = settings.currency || 'USD';
  const [open, setOpen] = useState(false);

  const previousMonth = useMemo(() => subMonths(new Date(), 1), []);
  const previousMonthKey = format(previousMonth, 'yyyy-MM');

  const recap = useMemo(() => {
    const start = startOfMonth(previousMonth);
    const end = endOfMonth(previousMonth);
    const monthTx = transactions.filter((t) =>
      isWithinInterval(parseISO(t.date), { start, end })
    );

    const income = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const saved = income - expense;

    const byCat = {};
    monthTx.filter((t) => t.type === 'expense').forEach((t) => {
      byCat[t.category] = (byCat[t.category] || 0) + t.amount;
    });
    const topCat = Object.entries(byCat).sort((a, b) => b[1] - a[1])[0];

    const txCount = monthTx.filter((t) => t.type === 'expense' || t.type === 'income').length;

    const prevPrev = subMonths(previousMonth, 1);
    const prevPrevStart = startOfMonth(prevPrev);
    const prevPrevEnd = endOfMonth(prevPrev);
    const prevPrevExpense = transactions
      .filter((t) => t.type === 'expense')
      .filter((t) => isWithinInterval(parseISO(t.date), { start: prevPrevStart, end: prevPrevEnd }))
      .reduce((s, t) => s + t.amount, 0);

    let comparison = null;
    if (prevPrevExpense > 0 && expense > 0) {
      const diff = ((expense - prevPrevExpense) / prevPrevExpense) * 100;
      comparison = { diff, prevPrevExpense };
    }

    return {
      income, expense, saved, txCount, topCat,
      monthLabel: format(previousMonth, 'MMMM yyyy'),
      comparison,
      hasData: monthTx.length > 0,
    };
  }, [transactions, previousMonth]);

  useEffect(() => {
    if (!recap.hasData) return;
    if (settings.lastRecapSeen === previousMonthKey) return;
    const today = new Date();
    if (today.getDate() > 7) return; // only show in first week of new month
    setOpen(true);
  }, [recap.hasData, settings.lastRecapSeen, previousMonthKey]);

  const close = async () => {
    setOpen(false);
    await updateSettings({ lastRecapSeen: previousMonthKey });
  };

  if (!open) return null;

  const topCatData = recap.topCat ? getCategoryById(recap.topCat[0], customCategories) : null;
  const savedPositive = recap.saved >= 0;

  return (
    <motion.div
      className="fixed inset-0 bg-black/70 backdrop-blur-[8px] flex items-center justify-center z-[1500] p-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={close}
    >
      <motion.div
        className="modal-content rounded-[20px] w-full max-w-[460px] max-h-[85vh] overflow-y-auto p-6"
        initial={{ opacity: 0, scale: 0.85, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center text-black text-[1.3rem]">
              <FiAward />
            </div>
            <div>
              <h3 className="text-text-primary text-[1.15rem] font-bold">{recap.monthLabel} Recap</h3>
              <p className="text-text-muted text-[0.78rem]">Here's how last month went</p>
            </div>
          </div>
          <button
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-white-4 text-text-secondary hover:bg-neon-red/15 hover:text-neon-red transition-all duration-200"
            onClick={close}
          >
            <FiX />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 my-5">
          <div className="bg-neon-green/[0.08] border border-neon-green/20 rounded-xl p-3.5 text-center">
            <FiTrendingUp className="text-neon-green text-[1.1rem] mx-auto mb-1.5" />
            <span className="block text-text-muted text-[0.7rem] uppercase tracking-[0.5px] mb-1">Income</span>
            <span className="text-neon-green text-[1.1rem] font-bold">{formatCurrency(recap.income, currency)}</span>
          </div>
          <div className="bg-neon-red/[0.08] border border-neon-red/20 rounded-xl p-3.5 text-center">
            <FiTrendingDown className="text-neon-red text-[1.1rem] mx-auto mb-1.5" />
            <span className="block text-text-muted text-[0.7rem] uppercase tracking-[0.5px] mb-1">Expense</span>
            <span className="text-neon-red text-[1.1rem] font-bold">{formatCurrency(recap.expense, currency)}</span>
          </div>
        </div>

        <div
          className="rounded-xl p-4 text-center mb-4 border"
          style={{
            background: savedPositive ? 'rgba(0, 255, 136, 0.06)' : 'rgba(255, 107, 107, 0.06)',
            borderColor: savedPositive ? 'rgba(0, 255, 136, 0.2)' : 'rgba(255, 107, 107, 0.2)',
          }}
        >
          <FiTarget className="text-[1.2rem] mx-auto mb-1.5" style={{ color: savedPositive ? '#00ff88' : '#ff6b6b' }} />
          <span className="block text-text-muted text-[0.72rem] uppercase tracking-[0.5px] mb-1">
            {savedPositive ? 'Saved' : 'Spent over income'}
          </span>
          <span
            className="text-[1.5rem] font-bold"
            style={{ color: savedPositive ? '#00ff88' : '#ff6b6b' }}
          >
            {formatCurrency(Math.abs(recap.saved), currency)}
          </span>
          {recap.income > 0 && savedPositive && (
            <p className="text-text-muted text-[0.75rem] mt-1.5">
              {((recap.saved / recap.income) * 100).toFixed(0)}% of your income saved
            </p>
          )}
        </div>

        {topCatData && (
          <div className="bg-white-2 border border-white-4 rounded-xl p-4 flex items-center gap-3 mb-4">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0"
              style={{ background: `${topCatData.color}18`, color: topCatData.color }}
            >
              <topCatData.icon />
            </div>
            <div className="flex-1 min-w-0">
              <span className="block text-text-muted text-[0.7rem] uppercase tracking-[0.5px]">Top Category</span>
              <span className="text-text-primary text-[0.95rem] font-semibold truncate block">{topCatData.name}</span>
              <span className="text-[0.78rem]" style={{ color: topCatData.color }}>
                {formatCurrency(recap.topCat[1], currency)} spent
              </span>
            </div>
          </div>
        )}

        {recap.comparison && (
          <div className="bg-white-2 border border-white-4 rounded-xl p-3.5 mb-4 text-center">
            <span className="text-text-muted text-[0.78rem]">
              You spent{' '}
              <span className={recap.comparison.diff >= 0 ? 'text-neon-red font-bold' : 'text-neon-green font-bold'}>
                {recap.comparison.diff >= 0 ? '+' : ''}{recap.comparison.diff.toFixed(0)}%
              </span>{' '}
              {recap.comparison.diff >= 0 ? 'more' : 'less'} than the previous month
            </span>
          </div>
        )}

        <div className="text-center text-text-muted text-[0.78rem] mb-5">
          {recap.txCount} transactions logged · Keep it up!
        </div>

        <button
          className="w-full gradient-btn py-[13px] rounded-xl text-black font-bold transition-all duration-200"
          onClick={close}
        >
          Got it
        </button>
      </motion.div>
    </motion.div>
  );
}
