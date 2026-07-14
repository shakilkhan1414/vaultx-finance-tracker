import { useState, useMemo } from 'react';
import {
  FiChevronLeft, FiChevronRight, FiPlus, FiX,
  FiArrowDownLeft, FiArrowUpRight, FiCalendar,
} from 'react-icons/fi';
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth,
  isSameDay, addMonths, subMonths, startOfWeek, endOfWeek, parseISO, isToday,
} from 'date-fns';
import { useData } from '../../context/DataContext';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { getCategoryById } from '../../utils/categories';
import { getWalletType } from '../../utils/walletTypes';
import Modal from '../UI/Modal';
import TransactionForm from '../Transactions/TransactionForm';

const TRANSFER_CATEGORY = { id: 'transfer', name: 'Transfer', color: '#00f0ff', icon: FiCalendar };
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Calendar() {
  const { transactions, settings, wallets, customCategories } = useData();
  const currency = settings.currency || 'USD';
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    return eachDayOfInterval({ start: gridStart, end: gridEnd });
  }, [currentMonth]);

  const txByDate = useMemo(() => {
    const map = {};
    transactions.forEach((t) => {
      if (!map[t.date]) map[t.date] = [];
      map[t.date].push(t);
    });
    return map;
  }, [transactions]);

  const monthStats = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    let income = 0;
    let expense = 0;
    transactions.forEach((t) => {
      const d = parseISO(t.date);
      if (d >= monthStart && d <= monthEnd) {
        if (t.type === 'income') income += t.amount;
        else if (t.type === 'expense') expense += t.amount;
      }
    });
    return { income, expense, net: income - expense };
  }, [transactions, currentMonth]);

  const maxDayExpense = useMemo(() => {
    let max = 0;
    Object.values(txByDate).forEach((txs) => {
      const sum = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      if (sum > max) max = sum;
    });
    return max;
  }, [txByDate]);

  const getDayData = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const txs = txByDate[dateStr] || [];
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const hasTransfer = txs.some((t) => t.type === 'transfer_in' || t.type === 'transfer_out');
    return { txs, income, expense, hasTransfer, dateStr };
  };

  const getCellTint = (expense) => {
    if (expense === 0 || maxDayExpense === 0) return 'transparent';
    const intensity = expense / maxDayExpense;
    if (intensity < 0.25) return 'rgba(255, 107, 107, 0.05)';
    if (intensity < 0.5) return 'rgba(255, 107, 107, 0.10)';
    if (intensity < 0.75) return 'rgba(255, 107, 107, 0.18)';
    return 'rgba(255, 107, 107, 0.25)';
  };

  const selectedDayTransactions = selectedDate
    ? (txByDate[selectedDate] || []).sort((a, b) =>
        (b.createdAt || '').localeCompare(a.createdAt || '')
      )
    : [];

  const selectedDayTotals = selectedDayTransactions.reduce(
    (acc, t) => {
      if (t.type === 'income') acc.income += t.amount;
      else if (t.type === 'expense') acc.expense += t.amount;
      return acc;
    },
    { income: 0, expense: 0 }
  );

  const getCategoryOrTransfer = (catId) =>
    catId === 'transfer' ? TRANSFER_CATEGORY : getCategoryById(catId, customCategories);


  return (
    <div className="flex flex-col gap-6">
      <div className="glass-card p-5 max-md:p-4 flex items-center justify-between gap-4 max-md:flex-col max-md:items-stretch">
        <div className="flex items-center gap-2 max-[480px]:justify-between">
          <button
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-white-4 border border-white-8 text-text-secondary hover:bg-white-6 hover:text-neon-cyan transition-all duration-200 shrink-0"
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          >
            <FiChevronLeft />
          </button>
          <h2 className="text-text-primary text-[1.15rem] max-[480px]:text-[1rem] font-bold min-w-[160px] max-[480px]:min-w-0 text-center flex-1">
            {format(currentMonth, 'MMMM yyyy')}
          </h2>
          <button
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-white-4 border border-white-8 text-text-secondary hover:bg-white-6 hover:text-neon-cyan transition-all duration-200 shrink-0"
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          >
            <FiChevronRight />
          </button>
          <button
            className="ml-2 px-3 py-2 rounded-xl bg-neon-cyan/10 border border-neon-cyan/20 text-neon-cyan text-[0.78rem] font-semibold hover:bg-neon-cyan/15 transition-all duration-200 shrink-0"
            onClick={() => setCurrentMonth(new Date())}
          >
            Today
          </button>
        </div>
        <div className="flex items-center gap-4 text-[0.82rem] max-[480px]:gap-2 max-[480px]:flex-wrap max-[480px]:justify-between">
          <div className="flex items-center gap-1.5">
            <FiArrowDownLeft className="text-neon-green" />
            <span className="text-neon-green font-semibold">{formatCurrency(monthStats.income, currency)}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <FiArrowUpRight className="text-neon-red" />
            <span className="text-neon-red font-semibold">{formatCurrency(monthStats.expense, currency)}</span>
          </div>
          <div className="flex items-center gap-1.5 pl-3 border-l border-white-8">
            <span className="text-text-muted text-[0.72rem] uppercase">Net</span>
            <span className={`font-bold ${monthStats.net >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
              {formatCurrency(monthStats.net, currency)}
            </span>
          </div>
        </div>
      </div>

      <div className="glass-card p-3">
        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS.map((d) => (
            <div key={d} className="text-center text-text-muted text-[0.72rem] uppercase tracking-[0.5px] font-semibold py-2">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day) => {
            const { txs, income, expense, hasTransfer, dateStr } = getDayData(day);
            const inMonth = isSameMonth(day, currentMonth);
            const isCurrent = isToday(day);
            const isSelected = selectedDate === dateStr;

            return (
              <button
                key={dateStr}
                onClick={() => setSelectedDate(dateStr)}
                className={`relative min-h-[70px] max-[480px]:min-h-[58px] aspect-square max-[480px]:aspect-auto p-1.5 max-[480px]:p-1 rounded-lg border transition-all duration-150 flex flex-col items-stretch text-left
                  ${inMonth ? 'border-white-5' : 'border-transparent opacity-40'}
                  ${isCurrent ? '!border-neon-cyan/50 ring-1 ring-neon-cyan/30' : ''}
                  ${isSelected ? '!border-neon-cyan/80 !bg-neon-cyan/[0.08]' : 'hover:border-neon-cyan/30 hover:bg-white-3'}
                `}
                style={{ background: isSelected ? undefined : getCellTint(expense) }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[0.78rem] max-[480px]:text-[0.7rem] font-semibold ${isCurrent ? 'text-neon-cyan' : inMonth ? 'text-text-primary' : 'text-text-muted'}`}>
                    {format(day, 'd')}
                  </span>
                  {txs.length > 0 && (
                    <div className="flex items-center gap-1 max-[480px]:gap-0.5">
                      {income > 0 && <span className="w-1.5 h-1.5 max-[480px]:w-1 max-[480px]:h-1 rounded-full bg-neon-green" />}
                      {expense > 0 && <span className="w-1.5 h-1.5 max-[480px]:w-1 max-[480px]:h-1 rounded-full bg-neon-red" />}
                      {hasTransfer && <span className="w-1.5 h-1.5 max-[480px]:w-1 max-[480px]:h-1 rounded-full bg-neon-cyan" />}
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-0.5 text-[0.65rem] max-[480px]:text-[0.5rem] mt-auto leading-tight">
                  {income > 0 && (
                    <span className="text-neon-green font-semibold truncate">+{formatCurrency(income, currency)}</span>
                  )}
                  {expense > 0 && (
                    <span className="text-neon-red font-semibold truncate">-{formatCurrency(expense, currency)}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <Modal
        isOpen={!!selectedDate && !showForm}
        onClose={() => setSelectedDate(null)}
        title={selectedDate ? formatDate(selectedDate) : ''}
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-text-muted text-[0.78rem]">
              {selectedDayTransactions.length} transaction{selectedDayTransactions.length !== 1 ? 's' : ''}
            </span>
            <button
              className="gradient-btn flex items-center gap-2 py-2 px-4 rounded-xl text-black font-semibold text-[0.82rem] transition-all duration-200"
              onClick={() => setShowForm(true)}
            >
              <FiPlus /> Add
            </button>
          </div>

          {(selectedDayTotals.income > 0 || selectedDayTotals.expense > 0) && (
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-neon-green/[0.08] border border-neon-green/20 rounded-xl p-3 text-center">
                <span className="text-text-muted text-[0.7rem] uppercase tracking-[0.5px] block mb-1">Income</span>
                <span className="text-neon-green text-[1.1rem] font-bold">{formatCurrency(selectedDayTotals.income, currency)}</span>
              </div>
              <div className="bg-neon-red/[0.08] border border-neon-red/20 rounded-xl p-3 text-center">
                <span className="text-text-muted text-[0.7rem] uppercase tracking-[0.5px] block mb-1">Expense</span>
                <span className="text-neon-red text-[1.1rem] font-bold">{formatCurrency(selectedDayTotals.expense, currency)}</span>
              </div>
            </div>
          )}

          {selectedDayTransactions.length === 0 ? (
            <div className="text-text-muted text-center py-6 text-[0.85rem]">
              No transactions on this day. Click "Add" to create one.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5 max-h-[55vh] overflow-y-auto">
              {selectedDayTransactions.map((tx) => {
                const isTransfer = tx.type === 'transfer_in' || tx.type === 'transfer_out';
                const cat = getCategoryOrTransfer(tx.category);
                const Icon = cat.icon;
                const wallet = wallets.find((w) => w.id === tx.walletId);
                const wt = wallet ? getWalletType(wallet.type) : null;
                const isIncomeLike = tx.type === 'income' || tx.type === 'transfer_in';
                const sign = isTransfer ? (tx.type === 'transfer_in' ? '+' : '-') : (tx.type === 'income' ? '+' : '-');
                return (
                  <div key={tx.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-white-2 hover:bg-white-3 transition-colors duration-150">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-[0.95rem] shrink-0"
                      style={{ background: `${cat.color}18`, color: cat.color }}
                    >
                      <Icon />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-text-primary text-[0.85rem] font-medium block whitespace-nowrap overflow-hidden text-ellipsis">
                        {tx.description || cat.name}
                      </span>
                      <span className="text-text-muted text-[0.7rem] flex items-center gap-1.5 flex-wrap">
                        <span>{cat.name}</span>
                        {wallet && (
                          <>
                            <span>·</span>
                            <span style={{ color: wt.color }}>{wallet.name}</span>
                          </>
                        )}
                      </span>
                    </div>
                    <span className={`font-bold text-[0.85rem] whitespace-nowrap ${isTransfer ? 'text-neon-cyan' : isIncomeLike ? 'text-neon-green' : 'text-neon-red'}`}>
                      {sign}{formatCurrency(tx.amount, currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={`Add Transaction - ${selectedDate ? formatDate(selectedDate) : ''}`}
      >
        <TransactionForm
          onClose={() => setShowForm(false)}
          editData={selectedDate ? { date: selectedDate } : null}
        />
      </Modal>
    </div>
  );
}
