import { CategoryIcon } from './CategoryIcon';
import { categoryOf } from '../constants/categories';
import { useTripData } from '../hooks/useTripData';
import { expenseEffect, homeView } from '../lib/balance';
import { formatMoney } from '../lib/money';
import { memberName } from '../lib/summary';
import type { Expense, Settlement } from '../types';
import { Avatar } from './Avatar';
import { IconTile } from './ui';

export function ExpenseRow({ e, onClick }: { e: Expense; onClick: () => void }) {
  const { trip, me, fx } = useTripData();
  const cat = categoryOf(e.category);
  const effect = expenseEffect(e, me.id);
  const iPaid = e.paidBy === me.id;
  const payer = trip.members.find((m) => m.id === e.paidBy);
  const refund = e.kind === 'refund';
  let status: { text: string; cls: string };
  if (refund && effect > 0) status = { text: `you get ${formatMoney(effect, e.currency)} back`, cls: 'text-lent' };
  else if (refund && effect < 0) status = { text: `you owe ${formatMoney(-effect, e.currency)}`, cls: 'text-owe' };
  else if (effect > 0) status = { text: `you lent ${formatMoney(effect, e.currency)}`, cls: 'text-lent' };
  else if (effect < 0) status = { text: `you owe ${formatMoney(-effect, e.currency)}`, cls: 'text-owe' };
  else if (iPaid) status = { text: 'just yours', cls: 'text-muted' };
  else status = { text: 'not involved', cls: 'text-muted' };

  return (
    <button onClick={onClick} className="flex min-h-16 w-full items-center gap-3 px-3 py-2.5 text-left transition active:scale-[0.99] active:bg-soft">
      <span className="relative">
        <IconTile color={cat.color} light={cat.light}>
          <CategoryIcon id={cat.id} size={28} />
        </IconTile>
        <span className="absolute -right-1.5 -bottom-1.5">
          <Avatar avatar={payer?.avatar} size={20} />
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">
          {refund && <span className="mr-1 rounded-full bg-sage-soft px-1.5 py-px text-[10px] font-bold text-sage uppercase">Refund</span>}
          {e.description || cat.label}
        </span>
        <span className="block truncate text-xs text-muted">
          {iPaid ? 'You' : memberName(trip, e.paidBy)} {refund ? 'got back' : 'paid'} {formatMoney(e.amount, e.currency)}
          {e.homeAmount && e.currency !== fx.home ? ' · card' : ''}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className={`block text-xs font-bold ${status.cls}`}>{status.text}</span>
        {e.currency !== fx.home && (
          <span className="block text-xs text-muted tabular-nums">
            {e.homeAmount ? '' : '≈ '}
            {refund ? '−' : ''}
            {formatMoney(homeView(e, fx).amount, fx.home)}
          </span>
        )}
      </span>
    </button>
  );
}

export function SettlementRow({ s, onClick }: { s: Settlement; onClick: () => void }) {
  const { trip, me } = useTripData();
  const n = (id: string) => (id === me.id ? 'You' : memberName(trip, id));
  const from = trip.members.find((m) => m.id === s.from);
  const to = trip.members.find((m) => m.id === s.to);
  return (
    <button onClick={onClick} className="flex min-h-16 w-full items-center gap-3 px-3 py-2.5 text-left active:bg-soft">
      <span className="flex w-[42px] shrink-0 -space-x-3">
        <Avatar avatar={from?.avatar} size={26} />
        <Avatar avatar={to?.avatar} size={26} />
      </span>
      <span className="flex-1 text-sm font-semibold">
        {n(s.from)} paid {s.to === me.id ? 'you' : memberName(trip, s.to)} {formatMoney(s.amount, s.currency)}
        <span className="block font-hand text-base leading-none font-normal text-sage">settled up 🤝</span>
      </span>
    </button>
  );
}
