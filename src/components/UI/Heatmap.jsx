import { useMemo, useState } from 'react';
import { format, parseISO, subDays, startOfWeek, addDays, isSameMonth, getDay } from 'date-fns';
import Modal from './Modal';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { getCategoryById } from '../../utils/categories';

const DAY_LABELS = ['Mon', 'Wed', 'Fri'];

export default function Heatmap({ transactions, customCategories = [], currency = 'USD', days = 365, cellSize = 11, gap = 3, showMonthLabels = true }) {
  const [selectedDate, setSelectedDate] = useState(null);

  const { weeks, maxAmount, monthLabels } = useMemo(() => {
    const today = new Date();
    const start = startOfWeek(subDays(today, days - 1), { weekStartsOn: 1 });
    const totalDays = Math.ceil((today - start) / (1000 * 60 * 60 * 24)) + 1;
    const numWeeks = Math.ceil(totalDays / 7);

    const txByDate = {};
    transactions.forEach((t) => {
      if (t.type !== 'expense') return;
      if (!txByDate[t.date]) txByDate[t.date] = 0;
      txByDate[t.date] += t.amount;
    });

    let max = 0;
    const weeksArr = [];
    for (let w = 0; w < numWeeks; w++) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        const date = addDays(start, w * 7 + d);
        if (date > today) {
          week.push(null);
          continue;
        }
        const dateStr = format(date, 'yyyy-MM-dd');
        const amount = txByDate[dateStr] || 0;
        if (amount > max) max = amount;
        week.push({ date: dateStr, amount });
      }
      weeksArr.push(week);
    }

    const months = [];
    let lastMonth = -1;
    weeksArr.forEach((week, i) => {
      const firstDay = week.find((d) => d !== null);
      if (!firstDay) return;
      const date = parseISO(firstDay.date);
      const month = date.getMonth();
      if (month !== lastMonth && isSameMonth(date, addDays(parseISO(firstDay.date), 6))) {
        months.push({ weekIdx: i, label: format(date, 'MMM') });
        lastMonth = month;
      }
    });

    return { weeks: weeksArr, maxAmount: max, monthLabels: months };
  }, [transactions, days]);

  const getColor = (amount) => {
    if (amount === 0) return 'rgba(255, 255, 255, 0.04)';
    if (maxAmount === 0) return 'rgba(255, 255, 255, 0.04)';
    const intensity = amount / maxAmount;
    if (intensity < 0.2) return 'rgba(255, 107, 107, 0.18)';
    if (intensity < 0.4) return 'rgba(255, 107, 107, 0.35)';
    if (intensity < 0.6) return 'rgba(255, 107, 107, 0.55)';
    if (intensity < 0.8) return 'rgba(255, 107, 107, 0.75)';
    return 'rgba(255, 107, 107, 0.95)';
  };

  const dayTransactions = useMemo(() => {
    if (!selectedDate) return [];
    return transactions
      .filter((t) => t.date === selectedDate)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [selectedDate, transactions]);

  const dayTotal = dayTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="w-full pb-2">
      <div className="flex flex-col gap-1 w-full min-w-0">
        {showMonthLabels && (
          <div
            className="relative h-4 text-[0.65rem] text-text-muted w-full"
            style={{ paddingLeft: 28 }}
          >
            <div className="relative w-full h-full">
              {monthLabels.map((m) => (
                <span
                  key={`${m.weekIdx}-${m.label}`}
                  className="absolute"
                  style={{ left: `${(m.weekIdx / weeks.length) * 100}%` }}
                >
                  {m.label}
                </span>
              ))}
            </div>
          </div>
        )}
        <div className="flex gap-1 w-full">
          <div className="flex flex-col text-[0.6rem] text-text-muted shrink-0" style={{ gap }}>
            {[0, 1, 2, 3, 4, 5, 6].map((d) => (
              <div
                key={d}
                className="flex items-center aspect-square"
                style={{ width: 22 }}
              >
                {d === 0 ? DAY_LABELS[0] : d === 2 ? DAY_LABELS[1] : d === 4 ? DAY_LABELS[2] : ''}
              </div>
            ))}
          </div>
          <div className="flex flex-1 min-w-0" style={{ gap }}>
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col flex-1 min-w-0" style={{ gap }}>
                {week.map((day, di) => {
                  if (!day) {
                    return <div key={di} className="aspect-square w-full" />;
                  }
                  return (
                    <button
                      key={di}
                      type="button"
                      title={`${formatDate(day.date)}${day.amount > 0 ? ` — ${formatCurrency(day.amount, currency)}` : ' — No spending'}`}
                      onClick={() => setSelectedDate(day.date)}
                      className="rounded-[2px] cursor-pointer transition-transform duration-100 hover:scale-125 hover:ring-1 hover:ring-neon-cyan aspect-square w-full"
                      style={{ background: getColor(day.amount) }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 text-[0.7rem] text-text-muted mt-2 ml-7">
          <span>Less</span>
          {[0, 0.18, 0.4, 0.6, 0.95].map((op, i) => (
            <span
              key={i}
              className="rounded-[2px]"
              style={{
                width: cellSize,
                height: cellSize,
                background: op === 0 ? 'rgba(255, 255, 255, 0.04)' : `rgba(255, 107, 107, ${op})`,
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      <Modal
        isOpen={!!selectedDate}
        onClose={() => setSelectedDate(null)}
        title={selectedDate ? formatDate(selectedDate) : ''}
      >
        <div className="flex flex-col gap-3">
          {dayTransactions.length === 0 ? (
            <p className="text-text-muted text-center py-6 text-[0.88rem]">No transactions on this day</p>
          ) : (
            <>
              <div className="bg-neon-red/[0.08] border border-neon-red/20 rounded-xl p-3 text-center">
                <span className="text-text-muted text-[0.72rem] uppercase tracking-[0.5px] block mb-1">Total Spent</span>
                <span className="text-neon-red text-[1.3rem] font-bold">{formatCurrency(dayTotal, currency)}</span>
              </div>
              <div className="flex flex-col gap-1.5 max-h-[300px] overflow-y-auto">
                {dayTransactions.map((tx) => {
                  const cat = getCategoryById(tx.category, customCategories);
                  const Icon = cat.icon;
                  return (
                    <div key={tx.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-white-2">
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
                        <span className="text-text-muted text-[0.7rem]">{cat.name}</span>
                      </div>
                      <span className={`font-bold text-[0.85rem] whitespace-nowrap ${tx.type === 'income' ? 'text-neon-green' : 'text-neon-red'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, currency)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
