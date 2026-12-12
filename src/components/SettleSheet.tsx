import { useState } from 'react';
import { useTripData } from '../hooks/useTripData';
import type { Transfer } from '../lib/balance';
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
  const { me, others, store, fx } = useTripData();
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
        <PersonPicker label="Who paid" value={from} onChange={setFrom} />
        <button
          onClick={() => {
            setFrom(to);
            setTo(from);
          }}
          aria-label="Swap"
          className="btn-3d mt-9 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card text-lg text-primary"
        >
          ⇄
        </button>
        <PersonPicker label="Paid to" value={to} onChange={setTo} />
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

      <div className="mt-4">
        <Field label="Date">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
        </Field>
      </div>

    </BottomSheet>
  );
}
