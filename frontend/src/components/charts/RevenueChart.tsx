import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatMonthLong, formatMonthShort } from '../../lib/dashboard';
import { money, plural, shortMoney } from '../../lib/format';

export interface MonthPoint {
  month: string;
  revenue_cents: number;
  deals_won: number;
}

export default function RevenueChart({ months }: { months: MonthPoint[] }) {
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const data = months.map((m) => ({
    ...m,
    label: formatMonthShort(m.month),
    fullLabel: formatMonthLong(m.month),
  }));

  const focusedPoint = focusedIndex !== null ? data[focusedIndex] : null;

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ width: '100%', height: 245 }} role="img" aria-label="Revenue won by month">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#06D6A0" stopOpacity={0.28} />
                <stop offset="100%" stopColor="#06D6A0" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'var(--muted)', fontSize: 12, fontFamily: 'var(--font-sans)' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              width={56}
              tickFormatter={(v: number) => shortMoney(v)}
              tick={{ fill: 'var(--muted)', fontSize: 12, fontFamily: 'var(--font-mono)' }}
            />
            <Tooltip
              cursor={{ stroke: 'var(--chart-cursor)', strokeDasharray: '3 3' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0]!.payload as MonthPoint & { fullLabel: string };
                return (
                  <div className="chart-tip">
                    <div>{p.fullLabel}</div>
                    <div className="val">{money(p.revenue_cents)}</div>
                    <div>{plural(p.deals_won, 'deal')}</div>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="revenue_cents"
              stroke="var(--chart-line)"
              strokeWidth={2.5}
              fill="url(#revGrad)"
              dot={(props) => {
                const { cx, cy, index } = props;
                if (cx === undefined || cy === undefined || index !== data.length - 1)
                  return <g key={index} />;
                return (
                  <circle
                    key={index}
                    cx={cx}
                    cy={cy}
                    r={4.5}
                    fill="var(--chart-line)"
                    stroke="var(--panel)"
                    strokeWidth={2}
                  />
                );
              }}
              activeDot={{
                r: 5,
                fill: 'var(--chart-line)',
                stroke: 'var(--panel)',
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {focusedPoint ? (
        <div
          className="chart-tip"
          role="status"
          style={{ position: 'absolute', top: 8, right: 12, pointerEvents: 'none' }}
        >
          <div>{focusedPoint.fullLabel}</div>
          <div className="val">{money(focusedPoint.revenue_cents)}</div>
          <div>{plural(focusedPoint.deals_won, 'deal')}</div>
        </div>
      ) : null}

      <div style={{ display: 'flex', gap: 2, marginTop: 4 }} aria-label="Revenue by month details">
        {data.map((m, idx) => (
          <button
            key={m.month}
            type="button"
            className="link-btn small"
            aria-label={`${m.fullLabel}: ${money(m.revenue_cents)}, ${plural(m.deals_won, 'deal')}`}
            style={{
              flex: 1,
              height: 6,
              borderRadius: 3,
              background: focusedIndex === idx ? 'var(--cerulean)' : 'transparent',
            }}
            onFocus={() => setFocusedIndex(idx)}
            onBlur={() => setFocusedIndex((cur) => (cur === idx ? null : cur))}
          />
        ))}
      </div>
    </div>
  );
}
