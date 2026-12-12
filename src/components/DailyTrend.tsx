import { useMemo } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { useTripData } from '../hooks/useTripData';
import { spendByDay } from '../lib/balance';
import { formatShortDate, tripDay } from '../lib/date';
import { formatMoney } from '../lib/money';
import { Card, SectionTitle } from './ui';

export function DailyTrend() {
  const { trip, expenses, fx } = useTripData();
  const data = useMemo(
    () =>
      spendByDay(expenses, fx, trip.startDate).map((d) => ({
        ...d,
        label: `D${tripDay(d.date, trip.startDate) ?? ''}`,
      })),
    [expenses, fx, trip.startDate],
  );
  if (data.length < 2) return null;

  return (
    <Card delay={340}>
      <SectionTitle note="trip days only, bookings excluded">Daily spend</SectionTitle>
      <div className="-mx-2 h-40">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 12, left: 12, bottom: 0 }}>
            <defs>
              <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F29A4A" stopOpacity={0.55} />
                <stop offset="100%" stopColor="#F2B544" stopOpacity={0.03} />
              </linearGradient>
              <linearGradient id="trend-line" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#F2B544" />
                <stop offset="100%" stopColor="#E24B2A" />
              </linearGradient>
            </defs>
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: 'var(--c-muted)' }} interval="preserveStartEnd" />
            <Tooltip
              cursor={{ stroke: 'var(--c-muted)', strokeDasharray: '3 3', strokeWidth: 1 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const p = payload[0].payload as { date: string; total: number; label: string };
                return (
                  <div className="card-3d !rounded-xl px-3 py-2 text-xs">
                    <div className="font-semibold text-muted">
                      {p.label} · {formatShortDate(p.date)}
                    </div>
                    <div className="font-display text-base font-semibold">{formatMoney(p.total, fx.home)}</div>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="total"
              stroke="url(#trend-line)"
              strokeWidth={2.5}
              fill="url(#trend-fill)"
              dot={false}
              activeDot={{ r: 5, fill: '#E24B2A', stroke: 'var(--c-card)', strokeWidth: 2 }}
              animationDuration={900}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
