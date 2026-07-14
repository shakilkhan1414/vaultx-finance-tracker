import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line,
} from 'recharts';
import { FiTrendingUp, FiTrendingDown, FiTarget, FiCalendar } from 'react-icons/fi';
import { useData } from '../../context/DataContext';
import {
  formatCurrency, formatDate, getMonthTransactions, calculateTotals,
  groupByCategory, getMonthlyTotals, getWeekTransactions,
  getLast30DaysTransactions,
} from '../../utils/helpers';
import { getCategoryById, expenseCategories, incomeCategories } from '../../utils/categories';
import Heatmap from '../UI/Heatmap';
import NetWorthChart from '../UI/NetWorthChart';

const periods = [
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: '30days', label: 'Last 30 Days' },
  { key: 'all', label: 'All Time' },
];

export default function Reports() {
  const { transactions, settings, customCategories } = useData();
  const currency = settings.currency || 'USD';
  const [period, setPeriod] = useState('month');

  const filteredTx = useMemo(() => {
    switch (period) {
      case 'week': return getWeekTransactions(transactions);
      case 'month': return getMonthTransactions(transactions);
      case '30days': return getLast30DaysTransactions(transactions);
      default: return transactions;
    }
  }, [transactions, period]);

  const totals = useMemo(() => calculateTotals(filteredTx), [filteredTx]);
  const monthlyData = useMemo(() => getMonthlyTotals(transactions, 6), [transactions]);

  const expenseBreakdown = useMemo(() => {
    const expenses = filteredTx.filter((t) => t.type === 'expense');
    const grouped = groupByCategory(expenses);
    return Object.entries(grouped)
      .map(([catId, data]) => {
        const cat = getCategoryById(catId, customCategories);
        return { id: catId, name: cat.name, value: data.total, color: cat.color, count: data.count };
      })
      .sort((a, b) => b.value - a.value);
  }, [filteredTx]);

  const incomeBreakdown = useMemo(() => {
    const incomes = filteredTx.filter((t) => t.type === 'income');
    const grouped = groupByCategory(incomes);
    return Object.entries(grouped)
      .map(([catId, data]) => {
        const cat = getCategoryById(catId, customCategories);
        return { id: catId, name: cat.name, value: data.total, color: cat.color, count: data.count };
      })
      .sort((a, b) => b.value - a.value);
  }, [filteredTx]);

  const topExpense = expenseBreakdown[0];
  const topIncome = incomeBreakdown[0];

  const topSpendingDay = useMemo(() => {
    const byDate = {};
    filteredTx
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        byDate[t.date] = (byDate[t.date] || 0) + t.amount;
      });
    const entries = Object.entries(byDate);
    if (entries.length === 0) return null;
    entries.sort((a, b) => b[1] - a[1]);
    return { date: entries[0][0], amount: entries[0][1] };
  }, [filteredTx]);
  const avgDailyExpense =
    totals.expense / (period === 'week' ? 7 : period === 'month' ? 30 : period === '30days' ? 30 : Math.max(1, transactions.length));
  const savingsRate = totals.income > 0 ? ((totals.balance / totals.income) * 100).toFixed(1) : 0;

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload) return null;
    return (
      <div className="rpt-tooltip">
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
      <div className="flex bg-white-3 rounded-[14px] p-1 gap-1 max-[480px]:flex-wrap">
        {periods.map((p) => (
          <button
            key={p.key}
            className={`flex-1 py-2.5 px-4 rounded-[11px] bg-transparent text-text-dim font-semibold text-[0.82rem] transition-all duration-200 whitespace-nowrap max-[480px]:flex-none max-[480px]:w-[calc(50%-4px)] border-none cursor-pointer hover:text-[#aaa] ${period === p.key ? 'bg-neon-cyan/10 !text-neon-cyan' : ''}`}
            onClick={() => setPeriod(p.key)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-3.5 max-lg:grid-cols-2">
        <motion.div className="glass-card p-[18px] flex items-center gap-3 max-md:col-span-2" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
          <FiTrendingUp className="text-[1.4rem] shrink-0" style={{ color: '#00ff88' }} />
          <div>
            <span className="block text-[#777] text-[0.72rem] uppercase tracking-[0.5px] mb-1">Total Income</span>
            <span className="block text-[1.1rem] font-bold" style={{ color: '#00ff88' }}>
              {formatCurrency(totals.income, currency)}
            </span>
          </div>
        </motion.div>
        <motion.div className="glass-card p-[18px] flex items-center gap-3 max-md:col-span-2" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <FiTrendingDown className="text-[1.4rem] shrink-0" style={{ color: '#ff6b6b' }} />
          <div>
            <span className="block text-[#777] text-[0.72rem] uppercase tracking-[0.5px] mb-1">Total Expenses</span>
            <span className="block text-[1.1rem] font-bold" style={{ color: '#ff6b6b' }}>
              {formatCurrency(totals.expense, currency)}
            </span>
          </div>
        </motion.div>
        <motion.div className="glass-card p-[18px] flex items-center gap-3" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <FiTarget className="text-[1.4rem] shrink-0" style={{ color: '#a855f7' }} />
          <div>
            <span className="block text-[#777] text-[0.72rem] uppercase tracking-[0.5px] mb-1">Savings Rate</span>
            <span className="block text-[1.1rem] font-bold" style={{ color: '#a855f7' }}>
              {savingsRate}%
            </span>
          </div>
        </motion.div>
        <motion.div className="glass-card p-[18px] flex items-center gap-3" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <FiCalendar className="text-[1.4rem] shrink-0" style={{ color: '#ffa726' }} />
          <div>
            <span className="block text-[#777] text-[0.72rem] uppercase tracking-[0.5px] mb-1">Transactions</span>
            <span className="block text-[1.1rem] font-bold" style={{ color: '#ffa726' }}>
              {filteredTx.length}
            </span>
          </div>
        </motion.div>
      </div>

      <NetWorthChart defaultDays={180} height={300} />

      <div className="glass-card p-[22px]">
        <h3 className="text-[#c0c0c0] text-[0.92rem] font-semibold mb-[18px]">Spending Heatmap (Last 12 Months)</h3>
        <Heatmap transactions={transactions} customCategories={customCategories} currency={currency} days={365} cellSize={12} gap={3} />
      </div>

      <div className="grid grid-cols-2 gap-5 max-lg:grid-cols-1">
        <div className="glass-card p-[22px]">
          <h3 className="text-[#c0c0c0] text-[0.92rem] font-semibold mb-[18px]">Monthly Overview (6 Months)</h3>
          {monthlyData.some((d) => d.income > 0 || d.expense > 0) ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="month" stroke="#444" fontSize={11} tickLine={false} />
                <YAxis stroke="#444" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="income" fill="#00ff88" radius={[4, 4, 0, 0]} name="Income" />
                <Bar dataKey="expense" fill="#ff6b6b" radius={[4, 4, 0, 0]} name="Expense" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-text-muted text-center py-10 px-5 text-[0.85rem]">No data available</div>
          )}
        </div>

        <div className="glass-card p-[22px]">
          <h3 className="text-[#c0c0c0] text-[0.92rem] font-semibold mb-[18px]">Net Savings Trend</h3>
          {monthlyData.some((d) => d.net !== 0) ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="month" stroke="#444" fontSize={11} tickLine={false} />
                <YAxis stroke="#444" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="net"
                  stroke="#a855f7"
                  strokeWidth={2.5}
                  dot={{ fill: '#a855f7', r: 4 }}
                  name="Net"
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-text-muted text-center py-10 px-5 text-[0.85rem]">No data available</div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5 max-lg:grid-cols-1">
        <div className="glass-card p-[22px]">
          <h3 className="text-[#c0c0c0] text-[0.92rem] font-semibold mb-[18px]">Expense Categories</h3>
          {expenseBreakdown.length > 0 ? (
            <>
              <div className="mb-4">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={expenseBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      dataKey="value"
                      strokeWidth={2}
                      stroke="#0a0a14"
                    >
                      {expenseBreakdown.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-2.5">
                {expenseBreakdown.map((cat) => (
                  <div key={cat.id} className="grid grid-cols-[12px_1fr_auto_auto] items-center gap-2.5 text-[0.82rem]">
                    <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: cat.color }} />
                    <span className="text-[#aaa]">{cat.name}</span>
                    <span className="text-text-muted text-[0.72rem]">{cat.count}x</span>
                    <span className="text-[#ddd] font-semibold text-right">{formatCurrency(cat.value, currency)}</span>
                    <div className="col-span-full h-[3px] bg-white-4 rounded-sm overflow-hidden">
                      <div
                        className="rpt-cat-bar h-full rounded-sm"
                        style={{
                          width: `${(cat.value / totals.expense) * 100}%`,
                          background: cat.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-text-muted text-center py-10 px-5 text-[0.85rem]">No expenses in this period</div>
          )}
        </div>

        <div className="glass-card p-[22px]">
          <h3 className="text-[#c0c0c0] text-[0.92rem] font-semibold mb-[18px]">Income Sources</h3>
          {incomeBreakdown.length > 0 ? (
            <>
              <div className="mb-4">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={incomeBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      dataKey="value"
                      strokeWidth={2}
                      stroke="#0a0a14"
                    >
                      {incomeBreakdown.map((entry, i) => (
                        <Cell key={i} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatCurrency(val, currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-col gap-2.5">
                {incomeBreakdown.map((cat) => (
                  <div key={cat.id} className="grid grid-cols-[12px_1fr_auto_auto] items-center gap-2.5 text-[0.82rem]">
                    <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: cat.color }} />
                    <span className="text-[#aaa]">{cat.name}</span>
                    <span className="text-text-muted text-[0.72rem]">{cat.count}x</span>
                    <span className="text-[#ddd] font-semibold text-right">{formatCurrency(cat.value, currency)}</span>
                    <div className="col-span-full h-[3px] bg-white-4 rounded-sm overflow-hidden">
                      <div
                        className="rpt-cat-bar h-full rounded-sm"
                        style={{
                          width: `${(cat.value / totals.income) * 100}%`,
                          background: cat.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-text-muted text-center py-10 px-5 text-[0.85rem]">No income in this period</div>
          )}
        </div>
      </div>

      {(topExpense || topIncome || topSpendingDay) && (
        <div className="glass-card p-[22px]">
          <h3 className="text-[#c0c0c0] text-[0.92rem] font-semibold mb-[18px]">Quick Insights</h3>
          <div className="grid grid-cols-3 gap-3.5 max-lg:grid-cols-1">
            {topSpendingDay && (
              <div className="bg-white-2 border border-white-4 rounded-[14px] p-4 flex flex-col gap-1">
                <span className="text-[#777] text-[0.72rem] uppercase tracking-[0.5px]">Top Spending Day</span>
                <span className="text-[1.05rem] font-bold text-neon-red">
                  {formatDate(topSpendingDay.date)}
                </span>
                <span className="text-text-muted text-[0.72rem]">
                  {formatCurrency(topSpendingDay.amount, currency)} spent
                </span>
              </div>
            )}
            {topExpense && (
              <div className="bg-white-2 border border-white-4 rounded-[14px] p-4 flex flex-col gap-1">
                <span className="text-[#777] text-[0.72rem] uppercase tracking-[0.5px]">Top Expense Category</span>
                <span className="text-[1.05rem] font-bold" style={{ color: topExpense.color }}>
                  {topExpense.name}
                </span>
                <span className="text-text-muted text-[0.72rem]">
                  {formatCurrency(topExpense.value, currency)} ({((topExpense.value / totals.expense) * 100).toFixed(0)}%)
                </span>
              </div>
            )}
            {topIncome && (
              <div className="bg-white-2 border border-white-4 rounded-[14px] p-4 flex flex-col gap-1">
                <span className="text-[#777] text-[0.72rem] uppercase tracking-[0.5px]">Top Income Source</span>
                <span className="text-[1.05rem] font-bold" style={{ color: topIncome.color }}>
                  {topIncome.name}
                </span>
                <span className="text-text-muted text-[0.72rem]">
                  {formatCurrency(topIncome.value, currency)} ({((topIncome.value / totals.income) * 100).toFixed(0)}%)
                </span>
              </div>
            )}
            <div className="bg-white-2 border border-white-4 rounded-[14px] p-4 flex flex-col gap-1">
              <span className="text-[#777] text-[0.72rem] uppercase tracking-[0.5px]">Avg Daily Expense</span>
              <span className="text-[1.05rem] font-bold" style={{ color: '#ff6b6b' }}>
                {formatCurrency(avgDailyExpense, currency)}
              </span>
              <span className="text-text-muted text-[0.72rem]">per day this period</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
