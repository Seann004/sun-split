import { useEffect, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CurrencySelect } from '../components/CurrencySelect';
import { useToast } from '../components/Toast';
import { Card, Field, SecondaryButton, SectionTitle, inputCls } from '../components/ui';
import { DEMO_ID, resetDemo } from '../data/memoryStore';
import { navigate } from '../hooks/useHashRoute';
import { useOpenSheet } from '../hooks/useSheets';
import { useTripData } from '../hooks/useTripData';
import { convert, decimals, formatMoney, fxOf } from '../lib/money';
import { fetchRate } from '../lib/rate';
import { buildCsv, buildSummary } from '../lib/summary';
import { forgetTrip } from '../lib/trips';
import { clearTripId, copyText, inviteLink, randomId, shareOrDownload } from '../lib/util';
import { defaultAvatar } from '../constants/avatars';
import type { TripPatch } from '../types';

export function Settings() {
  const { trip, me, uid, store, expenses, settlements, fx } = useTripData();
  const toast = useToast();
  const openSheet = useOpenSheet();
  const [name, setName] = useState(trip.name);
  const [rate, setRate] = useState(String(trip.rate));
  const [startDate, setStartDate] = useState(trip.startDate);
  const [rateBusy, setRateBusy] = useState(false);
  const [rateError, setRateError] = useState('');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const isDemo = trip.id === DEMO_ID;
  const link = inviteLink(trip.id);
  const twoCurrencies = trip.homeCurrency !== trip.tripCurrency;
  const currencyLocked = expenses.length > 0 || settlements.length > 0;

  useEffect(() => {
    setName(trip.name);
  }, [trip.name]);
  useEffect(() => {
    setRate(String(trip.rate));
  }, [trip.rate]);
  useEffect(() => {
    setStartDate(trip.startDate);
  }, [trip.startDate]);

  const patch = (p: TripPatch, msg = 'Saved') => {
    store.updateTrip(p);
    toast(msg);
  };

  const saveRate = (value: string) => {
    const r = Number(value);
    if (!(r > 0)) {
      setRate(String(trip.rate));
      setRateError('Enter a number above 0');
      return;
    }
    setRateError('');
    if (r !== trip.rate) patch({ rate: r }, 'Rate updated');
  };

  const getRate = async () => {
    setRateBusy(true);
    setRateError('');
    try {
      const r = await fetchRate(trip.tripCurrency, trip.homeCurrency);
      setRate(String(r));
      saveRate(String(r));
    } catch {
      setRateError("Couldn't get today's rate. Kept your value.");
    } finally {
      setRateBusy(false);
    }
  };

  const changeCurrency = (key: 'homeCurrency' | 'tripCurrency', code: string) => {
    const next = { ...trip, [key]: code };
    patch({ [key]: code, rate: next.homeCurrency === next.tripCurrency ? 1 : trip.rate }, 'Currency updated');
  };

  // A friendly example like "¥1,000 ≈ RM28" using the rate being typed.
  const sample = fxOf({ ...trip, rate: Number(rate) || trip.rate });
  const sampleTrip = (decimals(fx.trip) === 0 ? 1000 : 100) * 10 ** decimals(fx.trip);

  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle note="tap someone to change their look">Travellers</SectionTitle>
        <div className={`grid gap-3 ${trip.members.length > 2 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {trip.members.map((m) => (
            <button
              key={m.id}
              onClick={() => openSheet({ kind: 'profile', memberId: m.id })}
              className="btn-3d flex flex-col items-center gap-1 rounded-3xl bg-card p-3"
            >
              <Avatar avatar={m.avatar} size={64} animated />
              <span className="max-w-full truncate font-semibold">{m.name}</span>
              <span className="text-xs font-bold text-primary">{m.id === me.id ? 'You · Edit' : 'Edit'}</span>
            </button>
          ))}
        </div>
        {trip.members.length < 12 &&
          (adding ? (
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const n = newName.trim();
                if (!n) return;
                const i = trip.members.length;
                patch({ members: [...trip.members, { id: randomId(8), name: n, uids: [], avatar: defaultAvatar(i) }] }, `${n} added`);
                setNewName('');
                setAdding(false);
              }}
            >
              <input autoFocus placeholder="Name" value={newName} onChange={(e) => setNewName(e.target.value)} className={inputCls} maxLength={24} />
              <SecondaryButton type="submit" className="shrink-0" disabled={!newName.trim()}>
                Add
              </SecondaryButton>
            </form>
          ) : (
            <button onClick={() => setAdding(true)} className="mt-3 min-h-10 text-sm font-bold text-primary">
              + Add a traveller
            </button>
          ))}
      </Card>

      <Card className="space-y-4" delay={60}>
        <SectionTitle>Trip</SectionTitle>
        <Field label="Trip name">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name.trim() && name.trim() !== trip.name && patch({ name: name.trim() })}
            className={inputCls}
          />
        </Field>
        <Field label="Start date" hint="Used for Day 1, Day 2 labels. Before this date, new expenses default to your home currency.">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            onBlur={() => startDate && startDate !== trip.startDate && patch({ startDate })}
            className={inputCls}
          />
        </Field>
      </Card>

      <Card className="space-y-4" delay={120}>
        <SectionTitle note={currencyLocked ? 'locked once expenses exist' : undefined}>Money</SectionTitle>
        <div className="grid grid-cols-1 gap-3">
          <Field label="Home currency">
            <CurrencySelect value={trip.homeCurrency} onChange={(c) => changeCurrency('homeCurrency', c)} disabled={currencyLocked} />
          </Field>
          <Field label="Spending in">
            <CurrencySelect value={trip.tripCurrency} onChange={(c) => changeCurrency('tripCurrency', c)} disabled={currencyLocked} />
          </Field>
        </div>
        {twoCurrencies && (
          <>
            <Field label="Exchange rate" hint="Set this once to the rate you actually got. Changing it later shifts old balances slightly.">
              <div className="flex items-center gap-2">
                <span className="shrink-0 text-sm font-semibold">1 {trip.tripCurrency} =</span>
                <input
                  inputMode="decimal"
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                  onBlur={() => saveRate(rate)}
                  className={`${inputCls} tabular-nums`}
                />
                <span className="shrink-0 text-sm font-semibold">{trip.homeCurrency}</span>
              </div>
            </Field>
            <p className="text-xs text-muted">
              {formatMoney(sampleTrip, sample.trip, { hideCents: true })} ≈ {formatMoney(convert(sampleTrip, sample.trip, sample.home, sample), sample.home)}
            </p>
            {rateError && <p className="text-sm text-primary">{rateError}</p>}
            <SecondaryButton onClick={getRate} disabled={rateBusy} className="w-full">
              {rateBusy ? 'Getting rate…' : "☀️ Get today's rate"}
            </SecondaryButton>
          </>
        )}
      </Card>

      {!isDemo && (
        <Card className="space-y-3" delay={180}>
          <SectionTitle note="send this to your travel buddy">Invite</SectionTitle>
          <div className="inset-3d truncate rounded-2xl px-3.5 py-3 text-sm text-muted select-all">{link}</div>
          <p className="text-xs text-muted">
            Code: <span className="font-mono select-all">{trip.id}</span>
          </p>
          <SecondaryButton className="w-full" onClick={async () => toast((await copyText(link)) ? 'Link copied' : 'Copy failed')}>
            Copy invite link
          </SecondaryButton>
        </Card>
      )}

      <Card className="grid grid-cols-2 gap-3" delay={240}>
        <SecondaryButton onClick={async () => toast((await copyText(buildSummary(trip, expenses, settlements))) ? 'Summary copied' : 'Copy failed')}>
          📋 Copy summary
        </SecondaryButton>
        <SecondaryButton
          onClick={() => shareOrDownload(`${trip.name.replace(/[^\w-]+/g, '_')}_expenses.csv`, buildCsv(trip, expenses, settlements))}
        >
          📄 Export CSV
        </SecondaryButton>
      </Card>

      <Card className="space-y-3" delay={300}>
        <SectionTitle note="tap another name if the wrong one was picked">This device is</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          {trip.members.map((m) => (
            <button
              key={m.id}
              onClick={() => m.id !== me.id && store.joinAs(m.id, uid).then(() => toast(`Switched to ${m.name}`))}
              className={`flex min-h-12 items-center gap-2 truncate rounded-2xl px-2.5 font-semibold ${
                m.id === me.id ? 'bg-sage-soft ring-2 ring-sage' : 'btn-3d bg-card'
              }`}
            >
              <Avatar avatar={m.avatar} size={28} />
              <span className="truncate">{m.name}</span>
            </button>
          ))}
        </div>
      </Card>

      {!isDemo && (
        <SecondaryButton onClick={() => navigate('/trips')} className="w-full">
          🧳 All my trips
        </SecondaryButton>
      )}
      <button onClick={() => setConfirmLeave(true)} className="min-h-11 w-full text-sm font-bold text-primary">
        {isDemo ? 'Exit demo' : 'Leave trip on this device'}
      </button>
      <p className="pb-2 text-center font-hand text-lg text-muted">Sunsplit · open source · made for slow mornings</p>

      {confirmLeave && (
        <ConfirmDialog
          title={isDemo ? 'Exit demo?' : 'Leave on this device?'}
          message={isDemo ? 'Demo data on this device will be reset.' : 'The trip stays for everyone else. You can come back with the invite link.'}
          confirmLabel={isDemo ? 'Exit' : 'Leave'}
          danger
          onCancel={() => setConfirmLeave(false)}
          onConfirm={() => {
            if (isDemo) resetDemo();
            else forgetTrip(trip.id);
            clearTripId();
            navigate('/trips', true);
          }}
        />
      )}
    </div>
  );
}
