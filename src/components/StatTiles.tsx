import { useMemo } from 'react';
import { useTripData } from '../hooks/useTripData';
import { daysBetween, todayLocal } from '../lib/date';
import { homeView, memberSpent, sign, totalSpent } from '../lib/balance';
import { formatCompact } from '../lib/money';
import { sphereVars } from '../lib/color';

function Tile(props: { label: string; value: string; sub?: string; color: string; icon: string; delay: number }) {
  return (
    <div className="card-3d rise flex flex-col gap-2 !rounded-[1.25rem] p-3" style={{ ['--d' as string]: `${props.delay}ms` }}>
      <span className="sphere flex h-8 w-8 items-center justify-center rounded-full text-sm" style={sphereVars(props.color)}>
        {props.icon}
      </span>
      <div>
        <div className="truncate font-display text-lg leading-tight font-semibold tabular-nums">{props.value}</div>
        <div className="text-[11px] font-semibold text-muted">{props.label}</div>
        {props.sub && <div className="text-[11px] text-muted">{props.sub}</div>}
      </div>
    </div>
  );
}

export function StatTiles() {
  const { trip, me, expenses, fx } = useTripData();
  const stats = useMemo(() => {
    const total = totalSpent(expenses, fx);
    const mine = memberSpent(expenses, fx, me.id);
    const today = todayLocal();
    const started = trip.startDate && today >= trip.startDate;
    const days = started ? daysBetween(trip.startDate, today) + 1 : 0;
    const onTrip = expenses
      .filter((e) => started && e.date >= trip.startDate)
      .reduce((s, e) => s + sign(e) * homeView(e, fx).amount, 0);
    return { total, mine, days, perDay: days ? Math.round(onTrip / days) : 0, toGo: trip.startDate && !started ? daysBetween(today, trip.startDate) : 0 };
  }, [expenses, fx, me.id, trip.startDate]);
  const money = (v: number) => formatCompact(v, fx.home);

  return (
    <div className="grid grid-cols-3 gap-3">
      <Tile label="Total spent" value={money(stats.total)} color="#E24B2A" icon="💸" delay={60} />
      {stats.days ? (
        <Tile label="Per day" value={money(stats.perDay)} sub={`Day ${stats.days}`} color="#F2B544" icon="☀️" delay={120} />
      ) : (
        <Tile label="Days to go" value={String(stats.toGo || '–')} color="#F2B544" icon="🧳" delay={120} />
      )}
      <Tile label="Your share" value={money(stats.mine)} color="#556F59" icon="🌿" delay={180} />
    </div>
  );
}
