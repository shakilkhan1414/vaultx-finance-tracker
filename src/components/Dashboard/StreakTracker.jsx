import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { FiAward, FiZap } from 'react-icons/fi';
import { differenceInCalendarDays, parseISO, format } from 'date-fns';
import { useData } from '../../context/DataContext';
import { getCategoryById } from '../../utils/categories';

const MIN_TRANSACTIONS = 3;
const MAX_DISPLAY = 4;

const computeStreaks = (transactions, categoryId) => {
  const dateSet = new Set(
    transactions
      .filter((t) => t.type === 'expense' && t.category === categoryId)
      .map((t) => t.date)
  );
  if (dateSet.size === 0) return null;

  const dates = Array.from(dateSet).sort();
  const lastDate = parseISO(dates[dates.length - 1]);
  const currentStreak = differenceInCalendarDays(new Date(), lastDate);

  const firstDate = parseISO(dates[0]);
  const totalDaysTracked = differenceInCalendarDays(new Date(), firstDate);

  let bestGap = currentStreak;
  for (let i = 1; i < dates.length; i++) {
    const gap = differenceInCalendarDays(parseISO(dates[i]), parseISO(dates[i - 1])) - 1;
    if (gap > bestGap) bestGap = gap;
  }

  return {
    categoryId,
    count: dateSet.size,
    currentStreak,
    bestStreak: bestGap,
    totalDaysTracked,
    lastDate: dates[dates.length - 1],
  };
};

export default function StreakTracker() {
  const { transactions, customCategories } = useData();

  const streaks = useMemo(() => {
    const expenseTx = transactions.filter((t) => t.type === 'expense');
    const counts = {};
    expenseTx.forEach((t) => {
      counts[t.category] = (counts[t.category] || 0) + 1;
    });

    return Object.entries(counts)
      .filter(([, n]) => n >= MIN_TRANSACTIONS)
      .map(([catId]) => computeStreaks(transactions, catId))
      .filter(Boolean)
      .filter((s) => s.bestStreak >= 1)
      .sort((a, b) => {
        const aIsBest = a.currentStreak >= a.bestStreak;
        const bIsBest = b.currentStreak >= b.bestStreak;
        if (aIsBest && !bIsBest) return -1;
        if (bIsBest && !aIsBest) return 1;
        return b.currentStreak - a.currentStreak;
      })
      .slice(0, MAX_DISPLAY);
  }, [transactions]);

  if (streaks.length === 0) return null;

  return (
    <motion.div
      className="glass-card p-[22px]"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.45 }}
    >
      <div className="flex items-center justify-between mb-[18px] gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <FiZap className="text-neon-cyan text-[1.05rem]" />
          <h3 className="text-[#c0c0c0] text-[0.95rem] font-semibold">Streaks</h3>
        </div>
        <span className="text-text-muted text-[0.72rem]">Days since last purchase</span>
      </div>

      <div className="grid grid-cols-4 gap-3 max-lg:grid-cols-2 max-[480px]:grid-cols-1">
        {streaks.map((s, i) => {
          const cat = getCategoryById(s.categoryId, customCategories);
          const Icon = cat.icon;
          const isNewBest = s.currentStreak >= s.bestStreak && s.currentStreak > 0;
          const isOnFire = s.currentStreak >= 7;

          return (
            <motion.div
              key={s.categoryId}
              className="relative rounded-xl p-4 border overflow-hidden"
              style={{
                background: `${cat.color}08`,
                borderColor: isNewBest ? `${cat.color}40` : `${cat.color}18`,
              }}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
            >
              {isNewBest && (
                <div
                  className="absolute -right-3 -top-3 w-12 h-12 rounded-full opacity-30 blur-xl"
                  style={{ background: cat.color }}
                />
              )}
              <div className="relative">
                <div className="flex items-center justify-between mb-2.5">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-base"
                    style={{ background: `${cat.color}18`, color: cat.color }}
                  >
                    <Icon />
                  </div>
                  {isNewBest && (
                    <FiAward className="text-yellow-400 text-[0.95rem]" title="Personal best!" />
                  )}
                </div>
                <span className="block text-text-primary text-[0.85rem] font-semibold truncate mb-1">
                  {cat.name}
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span
                    className="text-[1.4rem] font-bold tabular-nums"
                    style={{ color: cat.color }}
                  >
                    {s.currentStreak}
                  </span>
                  <span className="text-text-muted text-[0.72rem]">
                    day{s.currentStreak !== 1 ? 's' : ''} {isOnFire ? '🔥' : ''}
                  </span>
                </div>
                <span className="block text-text-muted text-[0.68rem] mt-1.5">
                  Best: {s.bestStreak} day{s.bestStreak !== 1 ? 's' : ''}
                  {' · '}
                  Last: {format(parseISO(s.lastDate), 'MMM dd')}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
