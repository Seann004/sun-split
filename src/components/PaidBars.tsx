import { useMemo } from 'react';
import { useTripData } from '../hooks/useTripData';
import { paidByMember } from '../lib/balance';
import { lighten } from '../lib/color';
import { formatMoney } from '../lib/money';
import { Avatar } from './Avatar';
import { Card, SectionTitle } from './ui';

export function PaidBars() {
  const { trip, me, expenses, fx } = useTripData();
  const paid = useMemo(() => paidByMember(expenses, fx), [expenses, fx]);
  const total = Object.values(paid).reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...Object.values(paid));
  if (!total) return null;

  return (
    <Card delay={280}>
      <SectionTitle note="who's been tapping their card">Who paid</SectionTitle>
      <div className="space-y-4">
        {trip.members.map((m) => {
          const v = paid[m.id] ?? 0;
          const c = m.avatar?.color ?? '#E24B2A';
          return (
            <div key={m.id} className="flex items-center gap-3">
              <Avatar avatar={m.avatar} size={38} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="truncate font-semibold">{m.id === me.id ? 'You' : m.name}</span>
                  <span className="font-semibold tabular-nums">
                    {formatMoney(v, fx.home, { hideCents: true })}
                    <span className="ml-1.5 text-xs text-muted">{Math.round((v / total) * 100)}%</span>
                  </span>
                </div>
                <div className="inset-3d mt-1.5 h-3.5 overflow-hidden rounded-full">
                  <div
                    className="h-full rounded-full transition-[width] duration-700 ease-out"
                    style={{
                      width: `${Math.max(4, (v / max) * 100)}%`,
                      background: `linear-gradient(90deg, ${lighten(c, 0.35)}, ${c})`,
                      boxShadow: `inset 0 1px 0 rgba(255,255,255,.55), 0 2px 6px -1px ${c}aa`,
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
