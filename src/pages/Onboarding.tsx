import { useState } from 'react';
import { CurrencySelect, guessHomeCurrency } from '../components/CurrencySelect';
import { Logo } from '../components/Logo';
import { useToast } from '../components/Toast';
import { Card, Field, PrimaryButton, SecondaryButton, inputCls } from '../components/ui';
import { createFirestoreTrip } from '../data/firestoreStore';
import { DEMO_ID } from '../data/memoryStore';
import { firebaseConfigured } from '../firebase';
import { navigate } from '../hooks/useHashRoute';
import { todayLocal } from '../lib/date';
import { fetchRate } from '../lib/rate';
import { listTrips } from '../lib/trips';
import { copyText, extractTripId, inviteLink, saveTripId } from '../lib/util';

type Step = 'landing' | 'create' | 'created';

export function Onboarding({ uid, authError }: { uid: string | null; authError: string | null }) {
  const toast = useToast();
  const [step, setStep] = useState<Step>('landing');
  const [invite, setInvite] = useState('');
  const [inviteError, setInviteError] = useState('');
  const [tripName, setTripName] = useState('');
  const [myName, setMyName] = useState('');
  const [others, setOthers] = useState<string[]>(['']);
  const [trips] = useState(listTrips);
  const [home, setHome] = useState(guessHomeCurrency);
  const [spend, setSpend] = useState(guessHomeCurrency);
  const [startDate, setStartDate] = useState(todayLocal());
  const [rate, setRate] = useState('');
  const [rateMsg, setRateMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [tripId, setTripId] = useState('');
  const twoCurrencies = home !== spend;

  const openInvite = () => {
    const id = extractTripId(invite);
    if (!id) return setInviteError("That doesn't look like an invite link or code.");
    navigate(`/t/${id}`);
  };

  const getRate = async (from = spend, to = home) => {
    if (from === to) return;
    setRateMsg('Getting rate…');
    try {
      setRate(String(await fetchRate(from, to)));
      setRateMsg('');
    } catch {
      setRateMsg("Couldn't get today's rate. Enter it manually.");
    }
  };

  const pickSpend = (c: string) => {
    setSpend(c);
    setRate('');
    if (c !== home) getRate(c, home);
  };
  const pickHome = (c: string) => {
    setHome(c);
    setRate('');
    if (c !== spend) getRate(spend, c);
  };

  const rateOk = !twoCurrencies || Number(rate) > 0;
  const otherNames = others.map((n) => n.trim()).filter(Boolean);
  const canCreate = !!uid && tripName.trim() && myName.trim() && otherNames.length > 0 && rateOk && startDate;
  const create = async () => {
    if (!canCreate || !uid) return;
    setBusy(true);
    try {
      const id = await createFirestoreTrip(
        {
          name: tripName.trim(),
          myName: myName.trim(),
          otherNames,
          homeCurrency: home,
          tripCurrency: spend,
          rate: twoCurrencies ? Number(rate) : 1,
          startDate,
        },
        uid,
      );
      saveTripId(id);
      setTripId(id);
      setStep('created');
    } catch (e) {
      toast(`Could not create trip: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pt-safe mx-auto max-w-[480px] px-5 pb-10">
      <div className="flex flex-col items-center pt-12 pb-7 text-center">
        <div className="float">
          <Logo size={84} />
        </div>
        <h1 className="rise mt-4 text-5xl font-semibold tracking-tight">Sunsplit</h1>
        <p className="rise font-hand text-2xl text-sage" style={{ ['--d' as string]: '80ms' }}>
          share the sunrise, split the bill
        </p>
      </div>

      {!firebaseConfigured && (
        <Card className="mb-4 text-sm">
          Sync isn't set up on this copy yet. Add Firebase keys to <code>.env.local</code> (see README), or try the demo.
        </Card>
      )}
      {authError && <Card className="mb-4 text-sm text-primary">{authError}</Card>}

      {step === 'landing' && (
        <div className="space-y-4">
          {trips.length > 0 && (
            <Card className="space-y-2" delay={100}>
              <h2 className="text-lg font-semibold">Your trips</h2>
              {trips.map((t) => (
                <button
                  key={t.id}
                  onClick={() => navigate(`/t/${t.id}`)}
                  className="btn-3d flex min-h-12 w-full items-center justify-between rounded-2xl bg-card px-4 text-left font-semibold"
                >
                  <span className="truncate">{t.name}</span>
                  <span className="text-primary">→</span>
                </button>
              ))}
            </Card>
          )}
          <div className="rise" style={{ ['--d' as string]: '140ms' }}>
            <PrimaryButton onClick={() => setStep('create')} disabled={!firebaseConfigured || !uid}>
              {firebaseConfigured && !uid && !authError ? 'Connecting…' : trips.length ? 'Start a new trip' : 'Start a trip'}
            </PrimaryButton>
          </div>
          <Card className="space-y-3" delay={200}>
            <Field label="Got an invite?">
              <input
                placeholder="Paste invite link or code"
                value={invite}
                onChange={(e) => {
                  setInvite(e.target.value);
                  setInviteError('');
                }}
                className={inputCls}
                autoCapitalize="off"
                autoCorrect="off"
              />
            </Field>
            {inviteError && <p className="text-sm text-primary">{inviteError}</p>}
            <SecondaryButton onClick={openInvite} disabled={!invite.trim()} className="w-full">
              Join trip
            </SecondaryButton>
          </Card>
          <button onClick={() => navigate(`/t/${DEMO_ID}`)} className="min-h-11 w-full text-sm font-bold text-primary">
            Try the demo →
          </button>
        </div>
      )}

      {step === 'create' && (
        <Card className="space-y-4">
          <Field label="Trip name">
            <input placeholder="Spring in Seoul" value={tripName} onChange={(e) => setTripName(e.target.value)} className={inputCls} autoFocus />
          </Field>
          <Field label="Your name">
            <input value={myName} onChange={(e) => setMyName(e.target.value)} className={inputCls} />
          </Field>
          <Field label={others.length > 1 ? 'Travel buddies' : 'Travel buddy'}>
            <div className="space-y-2">
              {others.map((n, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    value={n}
                    aria-label={`Traveller ${i + 2}`}
                    onChange={(e) => setOthers((o) => o.map((x, j) => (j === i ? e.target.value : x)))}
                    className={inputCls}
                  />
                  {others.length > 1 && (
                    <button
                      type="button"
                      aria-label="Remove traveller"
                      onClick={() => setOthers((o) => o.filter((_, j) => j !== i))}
                      className="btn-3d h-12 w-12 shrink-0 rounded-2xl bg-card text-lg text-muted"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              {others.length < 11 && (
                <button type="button" onClick={() => setOthers((o) => [...o, ''])} className="min-h-10 text-sm font-bold text-primary">
                  + Add another traveller
                </button>
              )}
            </div>
          </Field>
          <div className="grid grid-cols-1 gap-3">
            <Field label="Home currency">
              <CurrencySelect value={home} onChange={pickHome} />
            </Field>
            <Field label="Spending in">
              <CurrencySelect value={spend} onChange={pickSpend} />
            </Field>
          </div>
          {twoCurrencies && (
            <Field label={`Rate: 1 ${spend} = ? ${home}`} hint={rateMsg || 'Use the rate you actually get when changing money.'}>
              <div className="flex gap-2">
                <input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} className={`${inputCls} tabular-nums`} />
                <SecondaryButton onClick={() => getRate()} className="shrink-0">
                  Today's rate
                </SecondaryButton>
              </div>
            </Field>
          )}
          <Field label="Trip starts">
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputCls} />
          </Field>
          <PrimaryButton onClick={create} disabled={!canCreate || busy}>
            {busy ? 'Creating…' : 'Create trip'}
          </PrimaryButton>
          <button onClick={() => setStep('landing')} className="min-h-11 w-full text-sm font-semibold text-muted">
            Back
          </button>
        </Card>
      )}

      {step === 'created' && (
        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="text-2xl font-semibold">Trip created 🌅</h2>
            <p className="text-sm text-muted">Send this link to {otherNames.length === 1 ? otherNames[0] : 'your travel buddies'}:</p>
            <div className="inset-3d rounded-2xl px-3.5 py-3 text-sm break-all select-all">{inviteLink(tripId)}</div>
            <SecondaryButton className="w-full" onClick={async () => toast((await copyText(inviteLink(tripId))) ? 'Link copied' : 'Copy failed')}>
              Copy invite link
            </SecondaryButton>
          </Card>
          <Card className="space-y-2 text-sm" delay={80}>
            <h3 className="text-lg font-semibold">Install on your phone</h3>
            <ol className="list-decimal space-y-1 pl-5 text-muted">
              <li>iPhone: open the link in Safari, tap Share, then “Add to Home Screen”.</li>
              <li>Android: open it in Chrome, tap ⋮, then “Install app”.</li>
              <li>If the installed app opens empty, paste the invite link and pick your name again.</li>
            </ol>
          </Card>
          <PrimaryButton onClick={() => navigate(`/t/${tripId}`, true)}>Open trip</PrimaryButton>
        </div>
      )}
    </div>
  );
}
