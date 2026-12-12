import { CategoryIcon } from './CategoryIcon';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, categoryOf } from '../constants/categories';
import { useTripData } from '../hooks/useTripData';
import { todayLocal } from '../lib/date';
import { convert, decimals, formatMoney, parseAmount, symbol, toInputString } from '../lib/money';
import { buildShares } from '../lib/split';
import type { CategoryId, Currency, Expense, ExpenseKind, SplitType } from '../types';
import { Avatar } from './Avatar';
import { BottomSheet } from './BottomSheet';
import { useToast } from './Toast';
import { PrimaryButton, Segmented, inputCls } from './ui';

const CUR_KEY = 'sunsplit.currency';

function defaultCurrency(home: Currency, trip: Currency, startDate: string): Currency {
  const phase = startDate && todayLocal() >= startDate ? 'trip' : 'pre';
  try {
    const saved = JSON.parse(localStorage.getItem(CUR_KEY) ?? 'null');
    if (saved?.phase === phase && (saved.c === home || saved.c === trip)) return saved.c;
  } catch {
    // ignore
  }
  return phase === 'trip' ? trip : home;
}

export function CurrencyToggle(props: { currencies: Currency[]; value: Currency; onChange: (c: Currency) => void }) {
  if (props.currencies.length < 2) {
    return <span className="inset-3d flex min-h-11 min-w-12 items-center justify-center rounded-2xl px-3 text-lg font-bold">{symbol(props.value)}</span>;
  }
  return (
    <div className="inset-3d flex rounded-2xl p-1">
      {props.currencies.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => props.onChange(c)}
          className={`min-h-10 min-w-12 rounded-xl px-2 text-base font-bold transition ${props.value === c ? 'btn-3d bg-pill text-ink' : 'text-muted'}`}
        >
          {symbol(c).trim()}
        </button>
      ))}
    </div>
  );
}

export function ExpenseSheet({ expense, onClose }: { expense?: Expense; onClose: () => void }) {
  const { trip, me, uid, memberIds, store, fx } = useTripData();
  const toast = useToast();
  const editing = !!expense;
  const amountRef = useRef<HTMLInputElement>(null);
  const currencies = fx.home === fx.trip ? [fx.home] : [fx.trip, fx.home];

  const [currency, setCurrency] = useState<Currency>(expense?.currency ?? defaultCurrency(fx.home, fx.trip, trip.startDate));
  const [amountStr, setAmountStr] = useState(expense ? toInputString(expense.amount, expense.currency) : '');
  const [category, setCategory] = useState<CategoryId | null>(expense?.category ?? null);
  const [paidBy, setPaidBy] = useState(expense?.paidBy ?? me.id);
  const [splitType, setSplitType] = useState<SplitType>(expense?.splitType ?? 'equal');
  const [showSplit, setShowSplit] = useState(!!expense && expense.splitType !== 'equal');
  const [exactStrs, setExactStrs] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      memberIds.map((id) => [id, expense?.splitType === 'exact' ? toInputString(expense.shares[id] ?? 0, expense.currency) : '']),
    ),
  );
  const [description, setDescription] = useState(expense?.description ?? '');
  const [date, setDate] = useState(expense?.date ?? todayLocal());
  const [note, setNote] = useState(expense?.note ?? '');
  const [showMore, setShowMore] = useState(!!expense && !!(expense.description || expense.note || expense.homeAmount));
  const [kind, setKind] = useState<ExpenseKind>(expense?.kind ?? 'expense');
  const [among, setAmong] = useState<string[]>(expense?.splitAmong?.length ? expense.splitAmong : memberIds);
  const [cardStr, setCardStr] = useState(expense?.homeAmount ? toInputString(expense.homeAmount, fx.home) : '');
  const refund = kind === 'refund';
  const group = memberIds.length > 2;

  useEffect(() => {
    if (!editing) amountRef.current?.focus();
  }, [editing]);

  const amount = parseAmount(amountStr, currency);
  const exact = useMemo(() => {
    const out: Record<string, number> = {};
    for (const id of memberIds) out[id] = parseAmount(exactStrs[id] || '0', currency) ?? NaN;
    return out;
  }, [exactStrs, memberIds, currency]);
  const shares = amount ? buildShares(splitType, amount, memberIds, paidBy, exact, among) : null;
  const cardAmount = currency !== fx.home && cardStr.trim() ? parseAmount(cardStr, fx.home) : null;
  const cardInvalid = currency !== fx.home && !!cardStr.trim() && !cardAmount;
  const amongOk = splitType === 'exact' || splitType === 'personal' || among.length > 0;
  const canSave = !!amount && amount > 0 && !!category && !!shares && !cardInvalid && amongOk;

  const nameOf = (id: string) => (id === me.id ? 'You' : (trip.members.find((m) => m.id === id)?.name ?? '?'));
  const fmt = (v: number) => {
    const main = formatMoney(v, currency);
    if (currency === fx.home) return main;
    const home = cardAmount && amount ? Math.round((v * cardAmount) / amount) : convert(v, currency, fx.home, fx);
    return `${main} (${formatMoney(home, fx.home)})`;
  };
  const others = among.filter((id) => id !== paidBy);

  let preview = '';
  if (amount) {
    const n = Math.max(1, among.length);
    if (splitType === 'equal') preview = `Each ${refund ? 'gets back' : 'pays'} ${amount % n ? 'about ' : ''}${fmt(Math.floor(amount / n))}`;
    else if (splitType === 'full')
      preview = refund
        ? `${others.length === 1 ? nameOf(others[0]) : 'Others'} ${others.length === 1 && others[0] === me.id ? 'get' : 'gets'} all ${fmt(amount)} back`
        : others.length === 1
          ? `${nameOf(others[0])} ${others[0] === me.id ? 'owe' : 'owes'} ${fmt(amount)}`
          : `Others owe ${fmt(amount)}`;
    else if (splitType === 'personal') preview = `Just for ${paidBy === me.id ? 'you' : nameOf(paidBy)}, no one ${refund ? 'gets any' : 'owes'}`;
    else {
      const sum = Object.values(exact).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
      const left = amount - sum;
      preview = left === 0 ? 'Adds up ✓' : left > 0 ? `${formatMoney(left, currency)} left to assign` : `${formatMoney(-left, currency)} too much`;
    }
  } else if (amount === null && !amountStr && currency !== fx.home) {
    preview = `1 ${fx.trip} = ${fx.rate} ${fx.home}`;
  }

  const pickCurrency = (c: Currency) => {
    setCurrency(c);
    const phase = trip.startDate && todayLocal() >= trip.startDate ? 'trip' : 'pre';
    localStorage.setItem(CUR_KEY, JSON.stringify({ c, phase }));
  };

  const save = () => {
    if (!canSave || !amount || !category || !shares) return;
    const input = {
      description: description.trim(),
      amount,
      currency,
      category,
      paidBy,
      splitType,
      shares,
      date: date || todayLocal(),
      note: note.trim(),
      kind,
      homeAmount: cardAmount ?? null,
      splitAmong: (splitType === 'equal' || splitType === 'full') && among.length < memberIds.length ? among : undefined,
    };
    if (expense) store.updateExpense(expense.id, input);
    else store.addExpense(input, uid);
    toast(editing ? 'Saved' : refund ? 'Refund added' : 'Expense added');
    onClose();
  };

  const splitLabels: Record<SplitType, string> = {
    equal: 'Equally',
    exact: 'Exact amounts',
    full: refund ? 'All to others' : others.length === 1 ? `${nameOf(others[0])} ${others[0] === me.id ? 'owe' : 'owes'} all` : 'Owed in full',
    personal: 'Personal',
  };
  const invalidMsg = decimals(currency) === 0 ? 'Whole numbers only' : `Up to ${decimals(currency)} decimals`;

  return (
    <BottomSheet
      title={editing ? (refund ? 'Edit refund' : 'Edit expense') : refund ? 'New refund' : 'New expense'}
      onClose={onClose}
      headerRight={
        editing && (
          <button
            onClick={() => {
              const removed = expense!;
              store.deleteExpense(removed.id);
              toast('Deleted', { label: 'Undo', onClick: () => store.restoreExpense(removed) });
              onClose();
            }}
            className="min-h-11 font-semibold text-primary"
          >
            Delete
          </button>
        )
      }
      footer={
        <PrimaryButton disabled={!canSave} onClick={save}>
          Save
        </PrimaryButton>
      }
    >
      <Segmented
        className="mt-1 mb-3"
        value={kind}
        onChange={setKind}
        options={[
          { value: 'expense', label: '💸 Expense' },
          { value: 'refund', label: '↩️ Refund' },
        ]}
      />
      <div className="card-3d flex items-center gap-2 !rounded-3xl p-3">
        <CurrencyToggle currencies={currencies} value={currency} onChange={pickCurrency} />
        <input
          ref={amountRef}
          inputMode={decimals(currency) === 0 ? 'numeric' : 'decimal'}
          placeholder="0"
          value={amountStr}
          onChange={(e) => setAmountStr(e.target.value)}
          aria-label="Amount"
          className="min-w-0 flex-1 bg-transparent text-right font-display text-[2.6rem] leading-none font-semibold tabular-nums outline-none placeholder:text-line"
        />
      </div>
      <p className={`mt-1.5 min-h-5 text-right text-sm ${amountStr && amount === null ? 'text-primary' : 'text-muted'}`}>
        {amountStr && amount === null ? invalidMsg : preview}
      </p>

      <div className="mt-3 grid grid-cols-4 gap-2">
        {CATEGORIES.map((c) => {
          const on = category === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              aria-pressed={on}
              className={`flex min-h-[4.5rem] flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-bold transition-all duration-200 ${
                on ? '-translate-y-0.5 text-white' : 'btn-3d bg-card'
              }`}
              style={
                on
                  ? {
                      background: `linear-gradient(160deg, ${c.light}, ${c.color})`,
                      boxShadow: `inset 0 1px 0 rgba(255,255,255,.5), 0 4px 0 ${c.color}, 0 10px 18px -6px ${c.color}`,
                    }
                  : undefined
              }
            >
              <CategoryIcon id={c.id} size={30} className={`transition-transform duration-300 ${on ? 'float scale-110' : ''}`} />
              {c.label}
            </button>
          );
        })}
      </div>
      {category && <p className="mt-1.5 text-center font-hand text-lg leading-none text-sage">{categoryOf(category).hint}</p>}

      <h3 className="mt-4 mb-2 font-sans text-[11px] font-bold tracking-[0.08em] text-muted uppercase">{refund ? 'Received by' : 'Paid by'}</h3>
      <div className="grid grid-cols-2 gap-2">
        {trip.members.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setPaidBy(m.id)}
            className={`flex min-h-14 items-center gap-2 truncate rounded-2xl px-2.5 font-semibold transition ${
              paidBy === m.id ? 'bg-sage-soft ring-2 ring-sage' : 'btn-3d bg-card'
            }`}
          >
            <Avatar avatar={m.avatar} size={32} animated={paidBy === m.id} />
            <span className="truncate">{m.id === me.id ? `${m.name} (me)` : m.name}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-sm">
          Split: <b>{splitLabels[splitType]}</b>
          {group && among.length < memberIds.length && (splitType === 'equal' || splitType === 'full') && (
            <span className="text-muted"> · {among.length} of {memberIds.length}</span>
          )}
        </span>
        <button type="button" onClick={() => setShowSplit((v) => !v)} className="min-h-11 text-sm font-bold text-primary">
          {showSplit ? 'Hide' : 'Change split'}
        </button>
      </div>
      {showSplit && (
        <div className="rise space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {(['equal', 'exact', 'full', 'personal'] as SplitType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSplitType(t)}
                className={`min-h-11 rounded-2xl px-2 text-sm font-semibold transition ${splitType === t ? 'btn-primary' : 'btn-3d bg-card'}`}
              >
                {splitLabels[t]}
              </button>
            ))}
          </div>
          {group && (splitType === 'equal' || splitType === 'full') && (
            <div>
              <div className="mt-1 mb-1.5 text-[11px] font-bold tracking-[0.08em] text-muted uppercase">Split between</div>
              <div className="flex flex-wrap gap-2">
                {trip.members.map((m) => {
                  const on = among.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setAmong((a) => (on ? a.filter((x) => x !== m.id) : [...a, m.id]))}
                      className={`flex min-h-10 items-center gap-1.5 rounded-full py-1 pr-3 pl-1 text-sm font-semibold transition ${
                        on ? 'bg-sage-soft ring-2 ring-sage' : 'btn-3d bg-card opacity-60'
                      }`}
                    >
                      <Avatar avatar={m.avatar} size={26} />
                      {m.id === me.id ? 'Me' : m.name}
                    </button>
                  );
                })}
              </div>
              {!amongOk && <p className="mt-1 text-sm text-primary">Pick at least one person.</p>}
            </div>
          )}
          {splitType === 'exact' && (
            <div className="inset-3d space-y-2 rounded-2xl p-3">
              {trip.members.map((m) => (
                <label key={m.id} className="flex items-center gap-2">
                  <Avatar avatar={m.avatar} size={26} />
                  <span className="flex-1 truncate font-semibold">{m.id === me.id ? `${m.name} (me)` : m.name}</span>
                  <span className="text-muted">{symbol(currency)}</span>
                  <input
                    inputMode={decimals(currency) === 0 ? 'numeric' : 'decimal'}
                    placeholder="0"
                    value={exactStrs[m.id] ?? ''}
                    onChange={(e) => setExactStrs((s) => ({ ...s, [m.id]: e.target.value }))}
                    className={`${inputCls} !min-h-10 w-28 bg-card text-right tabular-nums`}
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      <button type="button" onClick={() => setShowMore((v) => !v)} className="mt-1 min-h-11 text-sm font-bold text-primary">
        {showMore ? 'Fewer details ▴' : 'More details ▾'}
      </button>
      {!showMore && date !== todayLocal() && <span className="ml-2 text-sm text-muted">{date}</span>}
      {showMore && (
        <div className="rise space-y-3">
          <input
            placeholder={category ? `Description (${categoryOf(category).label})` : 'Description'}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputCls}
            maxLength={80}
          />
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          {currency !== fx.home && (
            <label className="block">
              <span className="mb-1.5 block text-[11px] font-bold tracking-[0.08em] text-muted uppercase">
                Paid by card? Amount charged in {fx.home}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-muted">{symbol(fx.home)}</span>
                <input
                  inputMode="decimal"
                  placeholder={amount ? toInputString(convert(amount, currency, fx.home, fx), fx.home) : 'optional'}
                  value={cardStr}
                  onChange={(e) => setCardStr(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
              <span className={`mt-1.5 block text-xs ${cardInvalid ? 'text-primary' : 'text-muted'}`}>
                {cardInvalid ? 'Check this amount' : "Uses the bank's real rate for this one instead of the trip rate."}
              </span>
            </label>
          )}
          <textarea placeholder="Note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={`${inputCls} py-2.5`} maxLength={300} />
        </div>
      )}

    </BottomSheet>
  );
}
