import { currencyInfo } from '../constants/currencies';
import type { Currency } from '../types';

/** Exchange context: 1 trip = rate home. */
export interface Fx {
  home: Currency;
  trip: Currency;
  rate: number;
}

const decCache = new Map<string, number>();
export function decimals(c: Currency): number {
  const hit = decCache.get(c);
  if (hit !== undefined) return hit;
  let d = currencyInfo(c).decimals;
  if (d === undefined) {
    try {
      d = new Intl.NumberFormat('en', { style: 'currency', currency: c }).resolvedOptions().maximumFractionDigits ?? 2;
    } catch {
      d = 2;
    }
  }
  decCache.set(c, d);
  return d;
}

export const symbol = (c: Currency) => currencyInfo(c).symbol;
const scale = (c: Currency) => 10 ** decimals(c);

/** Rounds half away from zero, so +x and -x round to mirror values. */
export const roundSym = (x: number) => Math.sign(x) * Math.round(Math.abs(x));

/** Parses user input like "1,200" or "12.5" into minor units. Returns null if invalid. */
export function parseAmount(input: string, c: Currency): number | null {
  const s = input.replace(/[,\s]/g, '').trim();
  if (!s) return null;
  const d = decimals(c);
  const re = d === 0 ? /^\d+$/ : new RegExp(`^\\d*(\\.\\d{0,${d}})?$`);
  if (!re.test(s) || s === '.') return null;
  const [whole, frac = ''] = s.split('.');
  return Number(whole || '0') * 10 ** d + Number((frac + '0'.repeat(d)).slice(0, d) || '0');
}

/** Minor units to a plain input string, e.g. 1250 MYR -> "12.50", 1200 JPY -> "1200". */
export function toInputString(amount: number, c: Currency): string {
  const d = decimals(c);
  if (d === 0) return String(amount);
  const s = (amount / 10 ** d).toFixed(d);
  return /\.0+$/.test(s) ? s.replace(/\.0+$/, '') : s;
}

export function formatMoney(amount: number, c: Currency, opts: { hideCents?: boolean } = {}): string {
  const d = decimals(c);
  const abs = Math.abs(amount);
  const showCents = d > 0 && !(opts.hideCents && abs % 10 ** d === 0);
  const body = (abs / 10 ** d).toLocaleString('en-US', {
    minimumFractionDigits: showCents ? d : 0,
    maximumFractionDigits: showCents ? d : 0,
  });
  return `${amount < 0 ? '-' : ''}${symbol(c)}${body}`;
}

/** Converts minor units between the two trip currencies. */
export function convert(amount: number, from: Currency, to: Currency, fx: Fx): number {
  if (from === to) return amount;
  const major = amount / scale(from);
  const rate = from === fx.trip && to === fx.home ? fx.rate : from === fx.home && to === fx.trip ? 1 / fx.rate : 1;
  return roundSym(major * rate * scale(to));
}

/** Minor units of any trip currency into home minor units. */
export const toHome = (amount: number, c: Currency, fx: Fx) => convert(amount, c, fx.home, fx);

export const fxOf = (t: { homeCurrency: Currency; tripCurrency: Currency; rate: number }): Fx => ({
  home: t.homeCurrency,
  trip: t.tripCurrency,
  rate: t.homeCurrency === t.tripCurrency ? 1 : t.rate,
});

/** Short form for tight spaces: RM4,998.18 -> RM5k, ¥21,797 -> ¥21.8k. */
export function formatCompact(amount: number, c: Currency): string {
  const major = Math.abs(amount) / scale(c);
  if (major < 1000) return `${amount < 0 ? '-' : ''}${symbol(c)}${Math.round(major)}`;
  const body = major.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: major < 10000 ? 1 : 0 });
  return `${amount < 0 ? '-' : ''}${symbol(c)}${body.toLowerCase()}`;
}
