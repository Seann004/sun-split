import { CategoryIcon } from '../components/CategoryIcon';
import { useEffect, useMemo, useState } from 'react';
import { ExpenseRow, SettlementRow } from '../components/ExpenseRow';
import { Chip, inputCls } from '../components/ui';
import { CATEGORIES, categoryOf } from '../constants/categories';
import { useOpenSheet } from '../hooks/useSheets';
import { useTripData } from '../hooks/useTripData';
import { formatDayHeader } from '../lib/date';
import { homeView, sign } from '../lib/balance';
import { formatMoney } from '../lib/money';
import type { Expense, Settlement } from '../types';

type Item = ({ kind: 'e'; v: Expense } | { kind: 's'; v: Settlement }) & { date: string; createdAt: number };

export function Activity({ initialCat }: { initialCat: string | null }) {
  const { trip, me, expenses, settlements, loaded, fx } = useTripData();
  const openSheet = useOpenSheet();
  const [cat, setCat] = useState<string | null>(initialCat);
  const [payer, setPayer] = useState<string | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => {
    setCat(initialCat);
  }, [initialCat]);

  const groups = useMemo(() => {
    const query = q.trim().toLowerCase();
    const es = expenses.filter(
      (e) =>
        (!cat || e.category === cat) &&
        (!payer || e.paidBy === payer) &&
        (!query ||
          e.description.toLowerCase().includes(query) ||
          (e.note ?? '').toLowerCase().includes(query) ||
          (e.kind === 'refund' && 'refund'.includes(query)) ||
          categoryOf(e.category).label.toLowerCase().includes(query)),
    );
    const ss = cat || query ? [] : settlements.filter((s) => !payer || s.from === payer);
    const items: Item[] = [
      ...es.map((v) => ({ kind: 'e' as const, v, date: v.date, createdAt: v.createdAt })),
      ...ss.map((v) => ({ kind: 's' as const, v, date: v.date, createdAt: v.createdAt })),
    ].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
    const map = new Map<string, Item[]>();
    for (const it of items) {
      if (!map.has(it.date)) map.set(it.date, []);
      map.get(it.date)!.push(it);
    }
    return [...map.entries()].map(([date, list]) => ({
      date,
      list,
      total: list.reduce((s, it) => s + (it.kind === 'e' ? sign(it.v) * homeView(it.v, fx).amount : 0), 0),
    }));
  }, [expenses, settlements, cat, payer, q, fx]);

  return (
    <div>
      <input type="search" placeholder="Search expenses" value={q} onChange={(e) => setQ(e.target.value)} className={`${inputCls} mb-3`} />
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pt-1 pb-3">
        <Chip active={!cat} onClick={() => setCat(null)}>
          All
        </Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c.id} active={cat === c.id} onClick={() => setCat(cat === c.id ? null : c.id)}>
            <CategoryIcon id={c.id} size={18} />
            {c.label}
          </Chip>
        ))}
      </div>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-4">
        <Chip active={!payer} onClick={() => setPayer(null)}>
          Anyone paid
        </Chip>
        {trip.members.map((m) => (
          <Chip key={m.id} active={payer === m.id} onClick={() => setPayer(payer === m.id ? null : m.id)}>
            {m.id === me.id ? 'I paid' : `${m.name} paid`}
          </Chip>
        ))}
      </div>

      {!loaded ? (
        <p className="py-10 text-center text-sm text-muted">Loading…</p>
      ) : groups.length === 0 ? (
        <div className="py-12 text-center">
          <div className="text-4xl">🌅</div>
          <p className="mt-2 font-hand text-xl text-sage">{expenses.length ? 'Nothing matches.' : 'No expenses yet. Tap + to add one.'}</p>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((g, i) => (
            <section key={g.date} className="rise" style={{ ['--d' as string]: `${Math.min(i, 6) * 50}ms` }}>
              <div className="flex items-baseline justify-between px-1 pb-2 text-xs font-bold text-muted">
                <span>{formatDayHeader(g.date, trip.startDate)}</span>
                {g.total > 0 && <span className="tabular-nums">{formatMoney(g.total, fx.home)}</span>}
              </div>
              <div className="card-3d divide-y divide-line/70 overflow-hidden">
                {g.list.map((it) =>
                  it.kind === 'e' ? (
                    <ExpenseRow key={it.v.id} e={it.v} onClick={() => openSheet({ kind: 'expense', expense: it.v })} />
                  ) : (
                    <SettlementRow key={it.v.id} s={it.v} onClick={() => openSheet({ kind: 'settle', settlement: it.v })} />
                  ),
                )}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
