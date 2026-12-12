import { useMemo, useState } from 'react';
import { useTripData } from '../hooks/useTripData';
import { computeNets, settleTolerance, type Transfer } from '../lib/balance';
import { todayLocal } from '../lib/date';
import { convert, decimals, formatMoney, parseAmount, toInputString } from '../lib/money';
import type { Currency, Settlement } from '../types';
import { Avatar } from './Avatar';
import { BottomSheet } from './BottomSheet';
import { CurrencyToggle } from './ExpenseSheet';
import { useToast } from './Toast';
import { Field, PrimaryButton, inputCls } from './ui';

function PersonPicker(props: { label: string; value: string; onChange: (id: string) => void }) {
  const { trip, me } = useTripData();
  return (
    <div className="flex-1">
      <div className="mb-1.5 text-center text-[11px] font-bold tracking-[0.08em] text-muted uppercase">{props.label}</div>
      <div className="flex flex-wrap justify-center gap-2">
        {trip.members.map((m) => {
          const on = props.value === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => props.onChange(m.id)}
              className={`flex w-20 flex-col items-center gap-1 rounded-2xl p-2 text-xs font-bold transition ${on ? 'bg-sage-soft ring-2 ring-sage' : 'opacity-55'}`}
            >
              <Avatar avatar={m.avatar} size={on ? 44 : 36} animated={on} />
              <span className="max-w-full truncate">{m.id === me.id ? 'Me' : m.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SettleSheet(props: { settlement?: Settlement; transfer?: Transfer; onClose: () => void }) {
  const { me, others, store, fx, trip, expenses, settlements, memberIds } = useTripData();
  const toast = useToast();
  const s = props.settlement;
  const t = props.transfer;
  const currencies = fx.home === fx.trip ? [fx.home] : [fx.home, fx.trip];

  const [from, setFrom] = useState(s?.from ?? t?.from ?? me.id);
  const [to, setTo] = useState(s?.to ?? t?.to ?? others[0]?.id ?? me.id);
  const [currency, setCurrency] = useState<Currency>(s?.currency ?? fx.home);
  const [amountStr, setAmountStr] = useState(s ? toInputString(s.amount, s.currency) : t ? toInputString(t.amount, fx.home) : '');
  const [touched, setTouched] = useState(false);
  const [date, setDate] = useState(s?.date ?? todayLocal());

  const amount = parseAmount(amountStr, currency);
  const canSave = !!amount && amount > 0 && from !== to;

  // How much `from` can pay `to` before the debt flips the other way (ignoring the payment being edited).
  const nets = useMemo(
    () => computeNets(memberIds, expenses, settlements.filter((x) => x.id !== s?.id), fx),
    [memberIds, expenses, settlements, s?.id, fx],
  );
  const owedBy = (a: string, b: string) => (a !== b ? Math.max(0, Math.min(-(nets[a] ?? 0), nets[b] ?? 0)) : 0);
  const owed = owedBy(from, to);
  const reverseOwed = owedBy(to, from);
  const wrongWay = from !== to && owed === 0 && reverseOwed > 0;
  // Set both people and pre-fill what the new payer owes (blank if nothing), unless editing a saved payment.
  const setPair = (a: string, b: string) => {
    setFrom(a);
    setTo(b);
    if (s) return;
    const o = owedBy(a, b);
    setTouched(false);
    setAmountStr(o ? toInputString(convert(o, fx.home, currency, fx), currency) : '');
  };
  const amountHome = amount ? convert(amount, currency, fx.home, fx) : 0;
  const over = owed > 0 && amountHome - owed > settleTolerance(fx);
  const nameOf = (id: string) => (id === me.id ? 'you' : (trip.members.find((m) => m.id === id)?.name ?? '?'));
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
  const useOwed = () => {
    setTouched(true);
    setAmountStr(toInputString(convert(owed, fx.home, currency, fx), currency));
  };

  const switchCurrency = (c: Currency) => {
    if (c === currency) return;
    // Convert the prefilled full balance so it still clears the debt.
    if (!touched && t && !s) setAmountStr(toInputString(convert(t.amount, fx.home, c, fx), c));
    else if (amount) setAmountStr(toInputString(convert(amount, currency, c, fx), c));
    setCurrency(c);
  };

  const save = () => {
    if (!canSave || !amount) return;
    const input = { from, to, amount, currency, date };
    if (s) store.updateSettlement(s.id, input);
    else store.addSettlement(input);
    toast('Payment recorded 🤝');
    props.onClose();
  };

  return (
    <BottomSheet
      title={s ? 'Edit payment' : 'Settle up'}
      onClose={props.onClose}
      headerRight={
        s && (
          <button
            onClick={() => {
              store.deleteSettlement(s.id);
              toast('Payment deleted', { label: 'Undo', onClick: () => store.restoreSettlement(s) });
              props.onClose();
            }}
            className="min-h-11 font-semibold text-primary"
          >
            Delete
          </button>
        )
      }
      footer={
        <PrimaryButton disabled={!canSave} onClick={save}>
          Record payment
        </PrimaryButton>
      }
    >
      <div className="flex items-start gap-1 pt-2">
        <PersonPicker label="Who paid" value={from} onChange={(id) => setPair(id, to)} />
        <button
          onClick={() => setPair(to, from)}
          aria-label="Swap"
          className="btn-3d mt-9 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card text-lg text-primary"
        >
          ⇄
        </button>
        <PersonPicker label="Paid to" value={to} onChange={(id) => setPair(from, id)} />
      </div>
      {from === to && <p className="mt-2 text-center text-sm text-primary">Pick two different people.</p>}

      <div className="card-3d mt-4 flex items-center gap-2 !rounded-3xl p-3">
        <CurrencyToggle currencies={currencies} value={currency} onChange={switchCurrency} />
        <input
          inputMode={decimals(currency) === 0 ? 'numeric' : 'decimal'}
          value={amountStr}
          placeholder="0"
          aria-label="Amount"
          onChange={(e) => {
            setTouched(true);
            setAmountStr(e.target.value);
          }}
          className="min-w-0 flex-1 bg-transparent text-right font-display text-[2.6rem] leading-none font-semibold tabular-nums outline-none placeholder:text-line"
        />
      </div>
      {amount && currency !== fx.home ? (
        <p className="mt-1.5 text-right text-sm text-muted">≈ {formatMoney(convert(amount, currency, fx.home, fx), fx.home)}</p>
      ) : null}

      {from !== to && (
        <div
          role={over || wrongWay ? 'alert' : undefined}
          className={`mt-3 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm ${over || wrongWay ? 'bg-primary/12 text-ink' : 'bg-soft text-muted'}`}
        >
          <p className="flex-1">
            {wrongWay ? (
              <>
                <b>Wrong way round?</b> {cap(nameOf(to))} {to === me.id ? 'owe' : 'owes'} {nameOf(from)}{' '}
                {formatMoney(reverseOwed, fx.home)}, not the other way. Recording this would add to that debt.
              </>
            ) : owed === 0 ? (
              <>Nobody owes anything between these two. Recording this would create a new debt.</>
            ) : over ? (
              <>
                <b>That's more than {nameOf(from)} {from === me.id ? 'owe' : 'owes'}</b> ({formatMoney(owed, fx.home)}). The
                extra {formatMoney(amountHome - owed, fx.home)} would then be owed back to {nameOf(from)}.
              </>
            ) : (
              <>
                {cap(nameOf(from))} {from === me.id ? 'owe' : 'owes'} {nameOf(to)} {formatMoney(owed, fx.home)} in total.
              </>
            )}
          </p>
          {wrongWay && (
            <button
              onClick={() => setPair(to, from)}
              className="btn-3d min-h-10 shrink-0 rounded-xl bg-card px-3 text-sm font-bold text-primary"
            >
              Switch direction
            </button>
          )}
          {owed > 0 && Math.abs(amountHome - owed) > settleTolerance(fx) && (
            <button onClick={useOwed} className="btn-3d min-h-10 shrink-0 rounded-xl bg-card px-3 text-sm font-bold text-primary">
              Use {formatMoney(owed, fx.home)}
            </button>
          )}
        </div>
      )}

      <div className="mt-4">
        <Field label="Date">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
        </Field>
      </div>

    </BottomSheet>
  );
}
