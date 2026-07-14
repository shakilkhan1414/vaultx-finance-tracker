import { useMemo, useState } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';
import { useData } from '../../context/DataContext';
import { formatCurrency, getNetWorthTimeline } from '../../utils/helpers';

const RANGES = [
  { key: 30, label: '30D' },
  { key: 90, label: '90D' },
  { key: 180, label: '6M' },
  { key: 365, label: '1Y' },
];

export default function NetWorthChart({ defaultDays = 180, height = 280 }) {
  const { wallets, transactions, settings } = useData();
  const currency = settings.currency || 'USD';
  const [days, setDays] = useState(defaultDays);

  const data = useMemo(
    () => getNetWorthTimeline(wallets, transactions, days),
    [wallets, transactions, days]
  );

  const current = data[data.length - 1]?.netWorth || 0;
  const start = data[0]?.netWorth || 0;
  const change = current - start;
  const changePct = start !== 0 ? (change / Math.abs(start)) * 100 : 0;
  const isPositive = change >= 0;

  const Tip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="chart-tooltip">
        <p className="text-text-secondary m-0 mb-1">{label}</p>
        <p style={{ color: '#00f0ff' }}>
          Net Worth: {formatCurrency(payload[0].value, currency)}
        </p>
      </div>
    );
  };

  const hasData = data.some((d) => d.netWorth !== 0);

  return (
    <div className="glass-card p-[22px]">
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <div>
          <h3 className="text-[#c0c0c0] text-[0.95rem] font-semibold mb-1">Net Worth Timeline</h3>
          {hasData && (
            <div className="flex items-baseline gap-2">
              <span className="text-text-primary text-[1.15rem] font-bold">
                {formatCurrency(current, currency)}
              </span>
              <span className={`text-[0.78rem] font-semibold ${isPositive ? 'text-neon-green' : 'text-neon-red'}`}>
                {isPositive ? '↑' : '↓'} {formatCurrency(Math.abs(change), currency)} ({changePct.toFixed(1)}%)
              </span>
            </div>
          )}
        </div>
        <div className="flex bg-white-3 rounded-xl p-1 gap-1">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setDays(r.key)}
              className={`py-1.5 px-3 rounded-[8px] text-[0.72rem] font-semibold transition-all duration-150 ${days === r.key ? 'bg-neon-cyan/[0.15] text-neon-cyan' : 'text-text-dim hover:text-text-link bg-transparent'}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {hasData ? (
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="netWorthGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isPositive ? '#00f0ff' : '#ff6b6b'} stopOpacity={0.4} />
                <stop offset="100%" stopColor={isPositive ? '#00f0ff' : '#ff6b6b'} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis
              dataKey="date"
              stroke="#444"
              fontSize={10}
              tickLine={false}
              interval="preserveStartEnd"
              minTickGap={40}
            />
            <YAxis stroke="#444" fontSize={10} tickLine={false} axisLine={false} />
            <Tooltip content={<Tip />} />
            <ReferenceLine y={0} stroke="rgba(255,107,107,0.3)" strokeDasharray="3 3" />
            <Area
              type="monotone"
              dataKey="netWorth"
              stroke={isPositive ? '#00f0ff' : '#ff6b6b'}
              strokeWidth={2.5}
              fill="url(#netWorthGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <div className="text-text-muted text-center py-12 text-[0.85rem]">
          Add wallets and transactions to see your net worth trend
        </div>
      )}
    </div>
  );
}
