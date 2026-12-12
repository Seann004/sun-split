import { CategoryIcon } from './CategoryIcon';
import { useMemo, useState } from 'react';
import { Cell, Pie, PieChart } from 'recharts';
import { CATEGORIES } from '../constants/categories';
import { navigate } from '../hooks/useHashRoute';
import { useTripData } from '../hooks/useTripData';
import { spendByCategory } from '../lib/balance';
import { formatMoney } from '../lib/money';
import { Card, IconTile, SectionTitle, Segmented } from './ui';

export function CategoryDonut() {
  const { trip, me, expenses, fx } = useTripData();
  const [view, setView] = useState<string>('total');
  const [active, setActive] = useState<string | null>(null);
  // Total, Me, plus everyone else when it fits; bigger groups get Total / Me only.
  const options = [
    { value: 'total', label: 'Total' },
    ...trip.members
      .filter((m) => trip.members.length <= 3 || m.id === me.id)
      .map((m) => ({ value: m.id, label: m.id === me.id ? 'Me' : m.name })),
  ];
  const byCat = useMemo(
    () => spendByCategory(expenses, fx, view === 'total' ? undefined : view),
    [expenses, fx, view],
  );
  const data = CATEGORIES.filter((c) => byCat[c.id] > 0).map((c) => ({ ...c, value: byCat[c.id] }));
  const total = data.reduce((s, d) => s + d.value, 0);
  // Categories where refunds outweigh spending: no slice, but listed so the centre matches "Total spent".
  const credits = CATEGORIES.filter((c) => byCat[c.id] < 0).map((c) => ({ ...c, value: byCat[c.id] }));
  const net = total + credits.reduce((s, d) => s + d.value, 0);
  const focus = data.find((d) => d.id === active);
  const open = (cat: string) => navigate(`/t/${trip.id}/activity?cat=${cat}`);
  const pct = (v: number) => `${Math.round((v / total) * 100)}%`;

  return (
    <Card delay={220}>
      <SectionTitle note="where the money went">Spending</SectionTitle>
      <Segmented value={view} options={options} onChange={setView} />
      {total === 0 ? (
        <p className="py-10 text-center text-sm text-muted">No spending yet. Tap + to add one.</p>
      ) : (
        <>
          <div
            className="relative mx-auto mt-4 h-[230px] w-[230px]"
            style={{ filter: 'drop-shadow(0 10px 12px rgba(140,70,15,.28))' }}
          >
            <PieChart width={230} height={230}>
              <defs>
                {data.map((d) => (
                  <linearGradient key={d.id} id={`cat-${d.id}`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor={d.light} />
                    <stop offset="100%" stopColor={d.color} />
                  </linearGradient>
                ))}
              </defs>
              <Pie
                data={data}
                dataKey="value"
                nameKey="label"
                innerRadius={72}
                outerRadius={108}
                paddingAngle={data.length > 1 ? 3 : 0}
                cornerRadius={8}
                stroke="none"
                startAngle={90}
                endAngle={-270}
                animationDuration={700}
                onClick={(d) => {
                  const id = (d.payload as { id: string }).id;
                  setActive((a) => (a === id ? null : id));
                }}
                onMouseEnter={(d) => setActive((d.payload as { id: string }).id)}
                onMouseLeave={() => setActive(null)}
              >
                {data.map((d) => (
                  <Cell
                    key={d.id}
                    fill={`url(#cat-${d.id})`}
                    opacity={active && active !== d.id ? 0.35 : 1}
                    className="cursor-pointer outline-none transition-opacity"
                  />
                ))}
              </Pie>
            </PieChart>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              {focus ? (
                <>
                  <CategoryIcon id={focus.id} size={36} className="float" />
                  <span className="text-xs font-semibold text-muted">
                    {focus.label} · {pct(focus.value)}
                  </span>
                  <span className="font-display text-xl font-semibold tabular-nums">{formatMoney(focus.value, fx.home, { hideCents: true })}</span>
                </>
              ) : (
                <>
                  <span className="text-xs font-semibold text-muted">{view === 'total' ? 'Total' : 'Share'}</span>
                  <span className="font-display text-2xl font-semibold tabular-nums">{formatMoney(net, fx.home, { hideCents: true })}</span>
                </>
              )}
            </div>
          </div>
          <ul className="mt-3 space-y-1">
            {data.map((d) => (
              <li key={d.id}>
                <button
                  onClick={() => open(d.id)}
                  onMouseEnter={() => setActive(d.id)}
                  onMouseLeave={() => setActive(null)}
                  className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-2 py-1 text-left transition ${active === d.id ? 'bg-soft' : ''}`}
                >
                  <IconTile color={d.color} light={d.light} size={34}>
                    <CategoryIcon id={d.id} size={24} />
                  </IconTile>
                  <span className="flex-1 font-semibold">{d.label}</span>
                  <span className="font-semibold tabular-nums">{formatMoney(d.value, fx.home)}</span>
                  <span className="w-10 text-right text-sm text-muted tabular-nums">{pct(d.value)}</span>
                </button>
              </li>
            ))}
            {credits.map((d) => (
              <li key={d.id}>
                <button
                  onClick={() => open(d.id)}
                  className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-2 py-1 text-left transition"
                >
                  <IconTile color={d.color} light={d.light} size={34}>
                    <CategoryIcon id={d.id} size={24} />
                  </IconTile>
                  <span className="flex-1 font-semibold">{d.label}</span>
                  <span className="font-semibold text-lent tabular-nums">−{formatMoney(-d.value, fx.home)}</span>
                  <span className="w-10 text-right text-xs text-muted">refund</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
