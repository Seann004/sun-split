const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as YYYY-MM-DD. Never uses toISOString (that is UTC). */
export function toLocalDateString(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const todayLocal = () => toLocalDateString(new Date());

export function parseLocalDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Whole days from a to b (b - a), DST safe. */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86_400_000);
}

/** 1-based trip day, or null before the trip starts. */
export function tripDay(date: string, startDate: string): number | null {
  if (!startDate) return null;
  const n = daysBetween(startDate, date);
  return n >= 0 ? n + 1 : null;
}

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatShortDate(s: string): string {
  const d = parseLocalDate(s);
  return `${d.getDate()} ${MO[d.getMonth()]}`;
}

/** "Sat, 20 Feb · Day 1" or "Mon, 5 Jan · Before trip". */
export function formatDayHeader(date: string, startDate: string): string {
  const d = parseLocalDate(date);
  const base = `${WD[d.getDay()]}, ${d.getDate()} ${MO[d.getMonth()]}`;
  const day = tripDay(date, startDate);
  return day ? `${base} · Day ${day}` : `${base} · Before trip`;
}
