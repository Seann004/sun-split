import { categoryOf } from '../constants/categories';
import type { Expense, Settlement, Trip } from '../types';
import { computeBalance, spendByCategory, totalSpent } from './balance';
import { formatMoney, fxOf } from './money';
import { memberName } from './summary';

/** Draws a sunrise image of the balance (1080×1350, portrait for chat apps). */
export async function drawShareCard(trip: Trip, expenses: Expense[], settlements: Settlement[]): Promise<Blob> {
  const fx = fxOf(trip);
  const W = 1080;
  const H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const display = '"Fraunces Variable", Georgia, serif';
  const body = '"DM Sans Variable", system-ui, sans-serif';
  const hand = '"Caveat", cursive';
  await Promise.all(
    [`600 80px ${display}`, `600 40px ${body}`, `600 56px ${hand}`].map((f) => document.fonts?.load(f).catch(() => null)),
  );

  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#F7C873');
  sky.addColorStop(0.45, '#F29A4A');
  sky.addColorStop(0.8, '#E24B2A');
  sky.addColorStop(1, '#B9381E');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);

  const sun = g.createRadialGradient(780, 980, 40, 780, 980, 320);
  sun.addColorStop(0, 'rgba(255,243,196,0.95)');
  sun.addColorStop(0.35, 'rgba(255,216,115,0.7)');
  sun.addColorStop(1, 'rgba(255,179,71,0)');
  g.fillStyle = sun;
  g.fillRect(0, 600, W, 750);
  g.fillStyle = '#FFE7A3';
  g.beginPath();
  g.arc(780, 990, 120, 0, Math.PI * 2);
  g.fill();

  const hill = (color: string, y: number, amp: number) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(W * 0.3, y - amp, W * 0.55, y + amp, W, y - amp * 0.4);
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.fill();
  };
  hill('#7FA37A', 1050, 70);
  hill('#556F59', 1140, 50);
  hill('#3E5544', 1230, 30);

  g.fillStyle = '#FFFAE4';
  g.textAlign = 'center';
  g.font = `600 52px ${hand}`;
  g.fillText(trip.name, W / 2, 130);

  const { transfers } = computeBalance(trip.members.map((m) => m.id), expenses, settlements, fx);
  let y = 300;
  if (!transfers.length) {
    g.font = `600 110px ${display}`;
    g.fillText('All square', W / 2, y + 40);
    g.font = `600 56px ${hand}`;
    g.fillText('nobody owes anything ☀', W / 2, y + 120);
    y += 200;
  } else {
    for (const t of transfers.slice(0, 4)) {
      g.font = `600 44px ${body}`;
      g.globalAlpha = 0.92;
      g.fillText(`${memberName(trip, t.from)} owes ${memberName(trip, t.to)}`, W / 2, y);
      g.globalAlpha = 1;
      g.font = `600 ${transfers.length > 1 ? 100 : 130}px ${display}`;
      g.fillText(formatMoney(t.amount, fx.home), W / 2, y + (transfers.length > 1 ? 105 : 135));
      y += transfers.length > 1 ? 180 : 230;
    }
  }

  const byCat = spendByCategory(expenses, fx);
  const top = Object.entries(byCat)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, v]) => `${categoryOf(id).label} ${formatMoney(v, fx.home, { hideCents: true })}`)
    .join('  ·  ');
  g.font = `600 40px ${body}`;
  g.globalAlpha = 0.9;
  g.fillText(`Total spent ${formatMoney(totalSpent(expenses, fx), fx.home, { hideCents: true })}`, W / 2, y + 40);
  g.font = `500 32px ${body}`;
  if (top) g.fillText(top, W / 2, y + 95);
  g.globalAlpha = 1;

  g.font = `600 44px ${hand}`;
  g.fillStyle = '#FFFAE4';
  g.fillText('Sunsplit · share the sunrise, split the bill', W / 2, H - 50);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), 'image/png'));
}
