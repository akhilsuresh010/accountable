import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatMonthLong, formatMonthShort } from '../../lib/dashboard';
import { plural } from '../../lib/format';
import type { MonthPoint } from './RevenueChart';

export default function DealsWonChart({ months }: { months: MonthPoint[] }) {
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const data = months.map((m) => ({
    ...m,
    label: formatMonthShort(m.month).slice(0, 1),
    fullLabel: formatMonthLong(m.month),
  }));

  const focusedPoint = focusedIndex !== null ? data[focusedIndex] : null;

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ width: '100%', height: 210 }} role="img" aria-label="Deals won by month">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="rgba(7, 59, 76, 0.08)" />
            <XAxis
              dataKey="label"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'rgba(7, 59, 76, 0.65)', fontSize: 12, fontFamily: 'var(--font-sans)' }}
            />
            <YAxis
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'rgba(7, 59, 76, 0.65)', fontSize: 12, fontFamily: 'var(--font-mono)' }}
            />
            <Tooltip
              cursor={{ fill: 'rgba(7, 59, 76, 0.04)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0]!.payload as MonthPoint & { fullLabel: string };
                return (
                  <div className="chart-tip">
                    <div>{p.fullLabel}</div>
                    <div className="val">{plural(p.deals_won, 'deal')} won</div>
                  </div>
                );
              }}
            />
            <Bar dataKey="deals_won" fill="#FFC145" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {focusedPoint ? (
        <div
          className="chart-tip"
          role="status"
          style={{ position: 'absolute', top: 8, right: 8, pointerEvents: 'none' }}
        >
          <div>{focusedPoint.fullLabel}</div>
          <div className="val">{plural(focusedPoint.deals_won, 'deal')} won</div>
        </div>
      ) : null}

      <div
        style={{ display: 'flex', gap: 2, marginTop: 4 }}
        aria-label="Deals won by month details"
      >
        {data.map((m, idx) => (
          <button
            key={m.month}
            type="button"
            className="link-btn small"
            aria-label={`${m.fullLabel}: ${plural(m.deals_won, 'deal')} won`}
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
