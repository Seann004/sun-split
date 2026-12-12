import { useMemo } from 'react';
import { useOpenSheet } from '../hooks/useSheets';
import { useTilt } from '../hooks/useTilt';
import { useTripData } from '../hooks/useTripData';
import { computeBalance } from '../lib/balance';
import { drawShareCard } from '../lib/shareCard';
import { shareOrDownload } from '../lib/util';
import { convert, formatMoney } from '../lib/money';
import { Avatar } from './Avatar';

function Scene() {
  return (
    <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <radialGradient id="sun-g" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFF3C4" />
          <stop offset="0.55" stopColor="#FFD873" />
          <stop offset="1" stopColor="#FFB347" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="sun-rise">
        <circle cx="300" cy="150" r="90" fill="url(#sun-g)" opacity="0.55" />
        <circle cx="300" cy="150" r="38" fill="#FFE7A3" />
      </g>
      <path d="M0 175 C60 150 110 150 170 168 C230 186 290 160 400 150 V220 H0Z" fill="#7FA37A" opacity="0.85" />
      <path d="M0 196 C80 176 150 186 220 196 C290 206 340 186 400 182 V220 H0Z" fill="#556F59" />
      <path d="M0 212 C90 202 170 208 250 212 C320 215 370 206 400 204 V220 H0Z" fill="#3E5544" />
    </svg>
  );
}

export function BalanceCard() {
  const { trip, me, expenses, settlements, memberIds, fx } = useTripData();
  const openSheet = useOpenSheet();
  const tilt = useTilt<HTMLDivElement>(5);
  const { transfers } = useMemo(
    () => computeBalance(memberIds, expenses, settlements, fx),
    [memberIds, expenses, settlements, fx],
  );
  const member = (id: string) => trip.members.find((m) => m.id === id);
  const name = (id: string) => (id === me.id ? 'You' : (member(id)?.name ?? '?'));
  const line = (from: string, to: string) =>
    from === me.id ? `You owe ${name(to)}` : to === me.id ? `${name(from)} owes you` : `${name(from)} owes ${name(to)}`;
  const mine = transfers.find((t) => t.from === me.id || t.to === me.id) ?? transfers[0];
  const twoCurrencies = fx.home !== fx.trip;

  return (
    <div
      ref={tilt}
      className="tilt rise relative overflow-hidden rounded-[1.75rem] text-[#fffae4] shadow-[0_1px_0_rgba(255,255,255,.35)_inset,0_18px_36px_-14px_rgba(196,70,30,.6),0_30px_60px_-30px_rgba(120,50,10,.55)]"
      style={{ background: 'linear-gradient(170deg, #F7C873 0%, #F29A4A 38%, #E24B2A 78%, #B9381E 100%)' }}
    >
      <Scene />
      <button
        aria-label="Share balance as an image"
        onClick={async () => {
          const blob = await drawShareCard(trip, expenses, settlements);
          await shareOrDownload(`${trip.name.replace(/[^\w-]+/g, '_')}_balance.png`, blob);
        }}
        className="absolute top-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#fffae4]/25 backdrop-blur transition active:scale-90"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" />
        </svg>
      </button>
      <div className="relative px-5 pt-5 pb-24" style={{ transform: 'translateZ(30px)' }}>
        {transfers.length === 0 ? (
          <div className="py-2 text-center">
            <div className="flex justify-center -space-x-2">
              {trip.members.slice(0, 4).map((m) => (
                <Avatar key={m.id} avatar={m.avatar} size={48} animated title={m.name} />
              ))}
            </div>
            <div className="mt-2 font-display text-3xl font-semibold drop-shadow-sm">All square</div>
            <div className="font-hand text-xl opacity-90">nobody owes anything ☀️</div>
          </div>
        ) : (
          <div className="space-y-3">
            {transfers.map((t) => (
              <div key={`${t.from}-${t.to}`} className="text-center">
                <div className="flex items-center justify-center gap-2">
                  <Avatar avatar={member(t.from)?.avatar} size={40} animated title={name(t.from)} />
                  <svg viewBox="0 0 40 12" className="h-3 w-10 opacity-80" aria-hidden>
                    <path d="M1 6h34m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <Avatar avatar={member(t.to)?.avatar} size={40} animated title={name(t.to)} />
                </div>
                <div className="mt-1 text-sm font-semibold opacity-90">{line(t.from, t.to)}</div>
                <div className="font-display text-[2.6rem] leading-none font-semibold tracking-tight tabular-nums drop-shadow-[0_2px_6px_rgba(120,30,0,.35)]">
                  {formatMoney(t.amount, fx.home)}
                </div>
                {twoCurrencies && (
                  <div className="mt-1 text-sm font-medium tabular-nums opacity-85">
                    about {formatMoney(convert(t.amount, fx.home, fx.trip, fx), fx.trip)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="absolute inset-x-4 bottom-4">
        <button
          onClick={() => openSheet({ kind: 'settle', transfer: mine })}
          className="min-h-12 w-full rounded-2xl bg-[#fffae4]/90 font-bold text-[#0f1616] shadow-[0_1px_0_#fff_inset,0_4px_0_rgba(30,45,35,.55),0_10px_20px_-8px_rgba(0,0,0,.45)] backdrop-blur transition active:translate-y-[3px] active:shadow-[0_1px_0_#fff_inset,0_1px_0_rgba(30,45,35,.55)]"
        >
          {transfers.length ? 'Settle up' : 'Record a payment'}
        </button>
      </div>
    </div>
  );
}
