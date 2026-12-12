import { describe, expect, it } from 'vitest';
import type { Expense, Settlement } from '../types';
import { computeBalance, computeNets, expenseEffect, paidByMember, simplifyDebts, spendByCategory, totalSpent } from './balance';
import { allocate, buildShares, equalShares, fullShares, personalShares, validateExact } from './split';
import { convert, formatMoney, parseAmount, toHome } from './money';
import { daysBetween, formatDayHeader, toLocalDateString, tripDay } from './date';

const A = 'sean';
const B = 'partner';
const ids = [A, B];
const RATE = 0.03;
const fx = (rate = RATE) => ({ home: 'MYR', trip: 'JPY', rate });

let n = 0;
function exp(p: Partial<Expense> & Pick<Expense, 'amount' | 'currency' | 'paidBy'>): Expense {
  const splitType = p.splitType ?? 'equal';
  return {
    id: `e${++n}`,
    description: '',
    category: 'food',
    splitType,
    shares: p.shares ?? buildShares(splitType, p.amount, ids, p.paidBy)!,
    date: '2027-02-20',
    createdBy: 'u',
    createdAt: 0,
    updatedAt: 0,
    ...p,
  };
}
const settle = (from: string, to: string, amount: number, currency: Settlement['currency']): Settlement => ({
  id: `s${++n}`,
  from,
  to,
  amount,
  currency,
  date: '2027-02-21',
  createdAt: 0,
});

describe('splits', () => {
  it('equal split of ¥1,001 gives the odd yen to the payer and sums exactly', () => {
    const s = equalShares(1001, ids, A);
    expect(s).toEqual({ [A]: 501, [B]: 500 });
    expect(s[A] + s[B]).toBe(1001);
  });

  it('equal split with 3 people distributes remainder to payer', () => {
    const s = equalShares(1000, ['a', 'b', 'c'], 'b');
    expect(s).toEqual({ a: 333, b: 334, c: 333 });
  });

  it('full: the other person owes everything', () => {
    expect(fullShares(1200, ids, A)).toEqual({ [A]: 0, [B]: 1200 });
  });

  it('personal: all on payer, no debt', () => {
    const e = exp({ amount: 5000, currency: 'JPY', paidBy: A, splitType: 'personal' });
    expect(personalShares(5000, ids, A)).toEqual({ [A]: 5000, [B]: 0 });
    expect(computeBalance(ids, [e], [], fx()).settled).toBe(true);
  });

  it('exact split that does not sum is rejected', () => {
    expect(validateExact({ [A]: 400, [B]: 500 }, 1000)).toBe(false);
    expect(buildShares('exact', 1000, ids, A, { [A]: 400, [B]: 500 })).toBeNull();
    expect(validateExact({ [A]: 400, [B]: 600 }, 1000)).toBe(true);
    expect(validateExact({ [A]: -100, [B]: 1100 }, 1000)).toBe(false);
  });

  it('exact split with one person at zero is valid', () => {
    expect(buildShares('exact', 1000, ids, A, { [A]: 0, [B]: 1000 })).toEqual({ [A]: 0, [B]: 1000 });
  });
});

describe('balance', () => {
  it('mixed JPY and MYR expenses give correct net in MYR', () => {
    // Sean pays RM200 flight split equally: partner owes RM100 (10000 sen)
    // Partner pays ¥2,000 ramen split equally: Sean owes ¥1,000 = RM30 (3000 sen)
    const es = [
      exp({ amount: 20000, currency: 'MYR', paidBy: A }),
      exp({ amount: 2000, currency: 'JPY', paidBy: B }),
    ];
    const nets = computeNets(ids, es, [], fx());
    expect(nets[A]).toBe(7000);
    expect(nets[B]).toBe(-7000);
    expect(simplifyDebts(nets)).toEqual([{ from: B, to: A, amount: 7000 }]);
  });

  it('settlement brings balance to zero', () => {
    const es = [exp({ amount: 20000, currency: 'MYR', paidBy: A })];
    expect(computeBalance(ids, es, [], fx()).settled).toBe(false);
    const r = computeBalance(ids, es, [settle(B, A, 10000, 'MYR')], fx());
    expect(r.settled).toBe(true);
    expect(r.nets[A]).toBe(0);
  });

  it('settling in yen clears a yen debt exactly', () => {
    const es = [exp({ amount: 3001, currency: 'JPY', paidBy: A })];
    const r = computeBalance(ids, es, [settle(B, A, 1500, 'JPY')], fx());
    expect(r.settled).toBe(true);
  });

  it('paying back the converted balance in yen counts as settled', () => {
    const es = [exp({ amount: 117490, currency: 'MYR', paidBy: A }), exp({ amount: 1201, currency: 'JPY', paidBy: A })];
    const owed = computeBalance(ids, es, [], fx(0.0305)).transfers[0].amount;
    const yen = convert(owed, 'MYR', 'JPY', fx(0.0305));
    expect(computeBalance(ids, es, [settle(B, A, yen, 'JPY')], fx(0.0305)).settled).toBe(true);
  });

  it('changing exchange rate updates balance', () => {
    const es = [exp({ amount: 10000, currency: 'JPY', paidBy: A })];
    expect(computeNets(ids, es, [], fx(0.03))[B]).toBe(-15000);
    expect(computeNets(ids, es, [], fx(0.032))[B]).toBe(-16000);
  });

  it('deleting an expense updates balance', () => {
    const e1 = exp({ amount: 10000, currency: 'MYR', paidBy: A });
    const e2 = exp({ amount: 4000, currency: 'MYR', paidBy: B });
    expect(computeNets(ids, [e1, e2], [], fx())[A]).toBe(3000);
    expect(computeNets(ids, [e1], [], fx())[A]).toBe(5000);
    expect(computeBalance(ids, [], [], fx()).settled).toBe(true);
  });

  it('nets always sum to zero for two people', () => {
    const es = [
      exp({ amount: 333, currency: 'JPY', paidBy: A }),
      exp({ amount: 777, currency: 'JPY', paidBy: B, splitType: 'full' }),
      exp({ amount: 1999, currency: 'MYR', paidBy: B }),
    ];
    const nets = computeNets(ids, es, [], fx(0.0305));
    expect(nets[A] + nets[B]).toBe(0);
  });

  it('greedy simplification works for 3 people', () => {
    const t = simplifyDebts({ a: 600, b: -400, c: -200 });
    expect(t).toEqual([
      { from: 'b', to: 'a', amount: 400 },
      { from: 'c', to: 'a', amount: 200 },
    ]);
  });

  it('spend by category counts totals or one member', () => {
    const es = [
      exp({ amount: 1000, currency: 'JPY', paidBy: A }),
      exp({ amount: 5000, currency: 'MYR', paidBy: A, category: 'stay', splitType: 'personal' }),
    ];
    expect(spendByCategory(es, fx())).toEqual({ food: 3000, stay: 5000 });
    expect(spendByCategory(es, fx(), B)).toEqual({ food: 1500 });
  });
});

describe('money', () => {
  it('parses amounts into minor units', () => {
    expect(parseAmount('1,200', 'JPY')).toBe(1200);
    expect(parseAmount('12.5', 'MYR')).toBe(1250);
    expect(parseAmount('0.05', 'MYR')).toBe(5);
    expect(parseAmount('12.345', 'MYR')).toBeNull();
    expect(parseAmount('12.5', 'JPY')).toBeNull();
    expect(parseAmount('', 'JPY')).toBeNull();
  });

  it('formats and converts', () => {
    expect(formatMoney(123456, 'MYR')).toBe('RM1,234.56');
    expect(formatMoney(4275, 'JPY')).toBe('¥4,275');
    expect(toHome(1000, 'JPY', fx(0.0305))).toBe(3050);
    expect(convert(13040, 'MYR', 'JPY', fx(0.0305))).toBe(4275);
    expect(formatMoney(150000, 'KRW')).toBe('₩150,000');
    expect(formatMoney(1999, 'SGD')).toBe('S$19.99');
    expect(parseAmount('3.5', 'EUR')).toBe(350);
  });

  it('works for any currency pair', () => {
    const kr = { home: 'SGD', trip: 'KRW', rate: 0.001 };
    // ₩30,000 dinner split equally -> partner owes ₩15,000 = S$15.00
    const es = [exp({ amount: 30000, currency: 'KRW', paidBy: A })];
    expect(computeNets(ids, es, [], kr)[B]).toBe(-1500);
    expect(convert(1500, 'SGD', 'KRW', kr)).toBe(15000);
  });

  it('works for a single-currency trip', () => {
    const local = { home: 'MYR', trip: 'MYR', rate: 1 };
    const es = [exp({ amount: 5000, currency: 'MYR', paidBy: B })];
    const r = computeBalance(ids, es, [], local);
    expect(r.transfers).toEqual([{ from: A, to: B, amount: 2500 }]);
  });
});

describe('date', () => {
  it('uses local dates and trip days', () => {
    expect(toLocalDateString(new Date(2027, 1, 20, 23, 59))).toBe('2027-02-20');
    expect(daysBetween('2027-02-20', '2027-03-01')).toBe(9);
    expect(tripDay('2027-02-20', '2027-02-20')).toBe(1);
    expect(tripDay('2027-02-19', '2027-02-20')).toBeNull();
    expect(formatDayHeader('2027-02-20', '2027-02-20')).toBe('Sat, 20 Feb · Day 1');
  });
});

describe('refunds, card amounts, groups', () => {
  it('a refund reverses who owes', () => {
    // Sean bought ¥10,000 of shopping split equally; partner owes ¥5,000.
    // Tax refund ¥1,000 comes back to Sean, split equally; partner is owed ¥500 of it.
    const buy = exp({ amount: 10000, currency: 'JPY', paidBy: A, category: 'shopping' });
    const refund = exp({ amount: 1000, currency: 'JPY', paidBy: A, category: 'shopping', kind: 'refund' });
    const nets = computeNets(ids, [buy, refund], [], fx());
    expect(nets[B]).toBe(-13500); // ¥4,500 at 0.03
    expect(spendByCategory([buy, refund], fx())).toEqual({ shopping: 27000 });
    expect(totalSpent([buy, refund], fx())).toBe(27000);
    expect(expenseEffect(refund, B)).toBe(500);
    expect(paidByMember([buy, refund], fx())[A]).toBe(27000);
  });

  it('a card-charged home amount overrides the trip rate', () => {
    // ¥10,000 charged as RM310.00 on the card (rate is 0.03 = RM300).
    const e = exp({ amount: 10000, currency: 'JPY', paidBy: A, homeAmount: 31000 });
    expect(computeNets(ids, [e], [], fx())[B]).toBe(-15500);
    expect(totalSpent([e], fx())).toBe(31000);
  });

  it('card amount splits exactly even when shares are odd', () => {
    const e = exp({ amount: 1001, currency: 'JPY', paidBy: A, homeAmount: 3001 });
    const nets = computeNets(ids, [e], [], fx());
    expect(nets[A] + nets[B]).toBe(0);
  });

  it('allocate keeps the total exact', () => {
    expect(allocate(100, { a: 1, b: 1, c: 1 })).toEqual({ a: 34, b: 33, c: 33 });
    expect(Object.values(allocate(3001, { a: 501, b: 500 })).reduce((x, y) => x + y)).toBe(3001);
  });

  it('equal split among a subset of a group', () => {
    const g = ['a', 'b', 'c'];
    expect(buildShares('equal', 900, g, 'a', undefined, ['a', 'b'])).toEqual({ a: 450, b: 450, c: 0 });
    expect(buildShares('full', 900, g, 'a', undefined, ['a', 'c'])).toEqual({ a: 0, b: 0, c: 900 });
    expect(buildShares('equal', 1000, g, 'c', undefined, ['a', 'b'])).toEqual({ a: 500, b: 500, c: 0 });
  });

  it('three people settle with the fewest payments', () => {
    const g = ['a', 'b', 'c'];
    const e = (amount: number, paidBy: string): Expense => ({
      ...exp({ amount, currency: 'MYR', paidBy }),
      shares: buildShares('equal', amount, g, paidBy)!,
    });
    const r = computeBalance(g, [e(9000, 'a'), e(3000, 'b')], [], fx());
    expect(r.transfers).toEqual([
      { from: 'c', to: 'a', amount: 4000 },
      { from: 'b', to: 'a', amount: 1000 },
    ]);
  });
});
