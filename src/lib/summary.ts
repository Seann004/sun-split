import { CATEGORIES, categoryOf } from '../constants/categories';
import type { Expense, Settlement, Trip } from '../types';
import { computeBalance, homeView, paidByMember, sign, spendByCategory, totalSpent } from './balance';
import { formatMoney, fxOf, toHome, toInputString } from './money';

export function memberName(trip: Trip, id: string) {
  return trip.members.find((m) => m.id === id)?.name ?? '?';
}

export function balanceText(trip: Trip, expenses: Expense[], settlements: Settlement[]): string[] {
  const fx = fxOf(trip);
  const { transfers } = computeBalance(
    trip.members.map((m) => m.id),
    expenses,
    settlements,
    fx,
  );
  if (!transfers.length) return ['All square ☀️'];
  return transfers.map((t) => `${memberName(trip, t.from)} owes ${memberName(trip, t.to)} ${formatMoney(t.amount, fx.home)}`);
}

export function buildSummary(trip: Trip, expenses: Expense[], settlements: Settlement[]): string {
  const fx = fxOf(trip);
  const money = (v: number) => formatMoney(v, fx.home, { hideCents: true });
  const byCat = spendByCategory(expenses, fx);
  const paid = paidByMember(expenses, fx);
  const personal = expenses.filter((e) => e.splitType === 'personal');
  const refunds = expenses.filter((e) => e.kind === 'refund');
  const personalTotal = personal.reduce((s, e) => s + sign(e) * homeView(e, fx).amount, 0);
  const refundTotal = refunds.reduce((s, e) => s + homeView(e, fx).amount, 0);
  return [
    `${trip.name} summary`,
    `Total spent: ${formatMoney(totalSpent(expenses, fx), fx.home)}`,
    CATEGORIES.filter((c) => byCat[c.id] > 0)
      .map((c) => `${c.label} ${money(byCat[c.id])}`)
      .join(' · '),
    trip.members.map((m) => `${m.name} paid ${money(paid[m.id] ?? 0)}`).join(' · '),
    personal.length ? `Includes ${money(personalTotal)} of personal items (not split)` : '',
    refunds.length ? `Refunds taken off: ${money(refundTotal)}` : '',
    ...balanceText(trip, expenses, settlements),
  ]
    .filter(Boolean)
    .join('\n');
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function buildCsv(trip: Trip, expenses: Expense[], settlements: Settlement[] = []): string {
  const fx = fxOf(trip);
  const header = [
    'Date',
    'Type',
    'Description',
    'Category',
    'Currency',
    'Amount',
    `Amount (${fx.home})`,
    'Card charged',
    'Paid by',
    'Split',
    'Split between',
    ...trip.members.map((m) => `${m.name} share`),
  ];
  const rows = [...expenses]
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((e) => {
      const s = sign(e);
      return [
        e.date,
        e.kind === 'refund' ? 'refund' : 'expense',
        e.description,
        categoryOf(e.category).label,
        e.currency,
        toInputString(s * e.amount, e.currency),
        toInputString(s * homeView(e, fx).amount, fx.home),
        e.homeAmount ? 'yes' : '',
        memberName(trip, e.paidBy),
        e.splitType,
        (e.splitAmong ?? trip.members.map((m) => m.id)).map((id) => memberName(trip, id)).join(' + '),
        ...trip.members.map((m) => toInputString(s * (e.shares[m.id] ?? 0), e.currency)),
      ];
    });
  const srows = settlements.map((p) => [
    p.date,
    'payment',
    `${memberName(trip, p.from)} paid ${memberName(trip, p.to)}`,
    '',
    p.currency,
    toInputString(p.amount, p.currency),
    toInputString(toHome(p.amount, p.currency, fx), fx.home),
    '',
    memberName(trip, p.from),
    '',
    '',
    ...trip.members.map(() => ''),
  ]);
  return [header, ...rows, ...srows].map((r) => r.map(csvCell).join(',')).join('\n');
}
