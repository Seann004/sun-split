import type { Expense, Settlement } from '../types';
import { decimals, roundSym, toHome, type Fx } from './money';
import { allocate } from './split';

/** +1 for spending, -1 for money coming back. */
export const sign = (e: Pick<Expense, 'kind'>) => (e.kind === 'refund' ? -1 : 1);

/** True when this expense has a card-charged home amount that overrides the trip rate. */
const usesCardAmount = (e: Expense, fx: Fx) => e.currency !== fx.home && !!e.homeAmount && e.homeAmount > 0;

/** The expense in home minor units (unsigned). Exact when a card amount was entered. */
export function homeView(e: Expense, fx: Fx): { amount: number; shares: Record<string, number> } {
  if (e.currency === fx.home) return { amount: e.amount, shares: e.shares };
  if (usesCardAmount(e, fx)) return { amount: e.homeAmount!, shares: allocate(e.homeAmount!, e.shares) };
  return {
    amount: toHome(e.amount, e.currency, fx),
    shares: Object.fromEntries(Object.entries(e.shares).map(([id, v]) => [id, toHome(v, e.currency, fx)])),
  };
}

export type CurrencyNets = Record<string, Record<string, number>>;

/**
 * Net per member per currency, in minor units. Positive = others owe them.
 * Kept per currency so the result is exact; conversion happens once at the end.
 */
export function netsByCurrency(
  memberIds: string[],
  expenses: Expense[],
  settlements: Settlement[],
  fx?: Fx,
): CurrencyNets {
  const nets: CurrencyNets = Object.fromEntries(memberIds.map((id) => [id, {}]));
  const add = (id: string, c: string, v: number) => {
    const m = (nets[id] ??= {});
    m[c] = (m[c] ?? 0) + v;
  };
  for (const e of expenses) {
    const sg = sign(e);
    if (fx && usesCardAmount(e, fx)) {
      // Card charged a known home amount: book the whole expense in home currency.
      const h = homeView(e, fx);
      add(e.paidBy, fx.home, sg * h.amount);
      for (const [id, share] of Object.entries(h.shares)) add(id, fx.home, -sg * share);
      continue;
    }
    add(e.paidBy, e.currency, sg * e.amount);
    for (const [id, share] of Object.entries(e.shares)) add(id, e.currency, -sg * share);
  }
  for (const s of settlements) {
    add(s.from, s.currency, s.amount);
    add(s.to, s.currency, -s.amount);
  }
  return nets;
}

/** Net per member in home minor units. */
export function computeNets(
  memberIds: string[],
  expenses: Expense[],
  settlements: Settlement[],
  fx: Fx,
): Record<string, number> {
  const byCur = netsByCurrency(memberIds, expenses, settlements, fx);
  return Object.fromEntries(
    Object.entries(byCur).map(([id, n]) => [
      id,
      Object.entries(n).reduce((sum, [c, v]) => sum + toHome(v, c, fx), 0),
    ]),
  );
}

export interface Transfer {
  from: string;
  to: string;
  /** Home minor units. */
  amount: number;
}

/** Greedy: largest debtor pays largest creditor. Ignores dust at or below tolerance. */
export function simplifyDebts(nets: Record<string, number>, tolerance = 1): Transfer[] {
  const debtors = Object.entries(nets)
    .filter(([, v]) => v < -tolerance)
    .map(([id, v]) => ({ id, v: -v }));
  const creditors = Object.entries(nets)
    .filter(([, v]) => v > tolerance)
    .map(([id, v]) => ({ id, v }));
  const out: Transfer[] = [];
  while (debtors.length && creditors.length) {
    debtors.sort((a, b) => b.v - a.v);
    creditors.sort((a, b) => b.v - a.v);
    const d = debtors[0];
    const c = creditors[0];
    const amt = Math.min(d.v, c.v);
    if (amt > tolerance) out.push({ from: d.id, to: c.id, amount: amt });
    d.v -= amt;
    c.v -= amt;
    if (d.v <= tolerance) debtors.shift();
    if (c.v <= tolerance) creditors.shift();
  }
  return out;
}

/** Less than one unit of the trip currency left counts as settled: paying back in it can't hit home cents exactly. */
export function settleTolerance(fx: Fx): number {
  if (fx.home === fx.trip) return 1;
  const oneTripUnitInHome = (fx.rate * 10 ** decimals(fx.home)) / 10 ** decimals(fx.trip);
  return Math.max(1, Math.ceil(oneTripUnitInHome));
}

export function computeBalance(memberIds: string[], expenses: Expense[], settlements: Settlement[], fx: Fx) {
  const nets = computeNets(memberIds, expenses, settlements, fx);
  const transfers = simplifyDebts(nets, settleTolerance(fx));
  return { nets, transfers, settled: transfers.length === 0 };
}

/** Spending per category in home minor units. `forMember` counts only that member's shares. */
export function spendByCategory(expenses: Expense[], fx: Fx, forMember?: string) {
  const out: Record<string, number> = {};
  for (const e of expenses) {
    const h = homeView(e, fx);
    const amt = forMember ? (h.shares[forMember] ?? 0) : h.amount;
    if (!amt) continue;
    out[e.category] = (out[e.category] ?? 0) + sign(e) * amt;
  }
  return out;
}

/** Total paid per member in home minor units. */
export function paidByMember(expenses: Expense[], fx: Fx) {
  const out: Record<string, number> = {};
  for (const e of expenses) out[e.paidBy] = (out[e.paidBy] ?? 0) + sign(e) * homeView(e, fx).amount;
  return out;
}

/** Spending per date in home minor units, ascending by date. */
export function spendByDay(expenses: Expense[], fx: Fx, from?: string) {
  const map = new Map<string, number>();
  for (const e of expenses) {
    if (from && e.date < from) continue;
    map.set(e.date, (map.get(e.date) ?? 0) + sign(e) * homeView(e, fx).amount);
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, total]) => ({ date, total }));
}

/** What the expense means for one member: positive = they lent, negative = they borrowed. */
export function expenseEffect(e: Expense, memberId: string): number {
  return sign(e) * ((e.paidBy === memberId ? e.amount : 0) - (e.shares[memberId] ?? 0));
}

/** Total spending in home minor units (refunds subtract). */
export const totalSpent = (expenses: Expense[], fx: Fx) =>
  expenses.reduce((s, e) => s + sign(e) * homeView(e, fx).amount, 0);

/** One member's share of spending in home minor units (refunds subtract). */
export const memberSpent = (expenses: Expense[], fx: Fx, memberId: string) =>
  expenses.reduce((s, e) => s + sign(e) * (homeView(e, fx).shares[memberId] ?? 0), 0);

export { roundSym };
