import { useEffect, useMemo, useState } from 'react';
import { Avatar } from '../components/Avatar';
import { ExpenseSheet } from '../components/ExpenseSheet';
import { ProfileSheet } from '../components/ProfileSheet';
import { SettleSheet } from '../components/SettleSheet';
import { Fab, OfflinePill, TabBar, type Tab } from '../components/TabBar';
import { PrimaryButton } from '../components/ui';
import { firestoreStore } from '../data/firestoreStore';
import { DEMO_ID, memoryStore } from '../data/memoryStore';
import { navigate } from '../hooks/useHashRoute';
import { SheetCtx, type SheetState } from '../hooks/useSheets';
import { TripDataProvider, useTripDoc, useTripData } from '../hooks/useTripData';
import { daysBetween, todayLocal } from '../lib/date';
import { rememberTrip } from '../lib/trips';
import { clearTripId, saveTripId } from '../lib/util';
import { Activity } from './Activity';
import { Home } from './Home';
import { Join } from './Join';
import { Settings } from './Settings';

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-8 text-center">{children}</div>;
}

export function TripApp(props: { tripId: string; tab: Tab; uid: string; query: URLSearchParams }) {
  const { tripId, uid } = props;
  const store = useMemo(() => (tripId === DEMO_ID ? memoryStore() : firestoreStore(tripId)), [tripId]);
  const { trip, meta, error } = useTripDoc(store);
  const me = trip?.members.find((m) => m.uids.includes(uid));

  useEffect(() => {
    if (!me || !trip) return;
    saveTripId(tripId);
    if (tripId !== DEMO_ID) rememberTrip(tripId, trip.name);
  }, [me, tripId, trip]);

  if (error) {
    return (
      <Centered>
        <p className="text-muted">Couldn't open this trip. {error.message}</p>
        <PrimaryButton onClick={() => navigate('/', true)}>Back</PrimaryButton>
      </Centered>
    );
  }
  if (trip === undefined) return <Centered><p className="font-hand text-2xl text-sage">waking up the sun…</p></Centered>;
  if (trip === null) {
    return (
      <Centered>
        <p className="text-muted">
          {meta.fromCache ? "You're offline and this trip isn't saved on this device yet." : 'Trip not found. Check the link.'}
        </p>
        <PrimaryButton
          onClick={() => {
            clearTripId();
            navigate('/', true);
          }}
        >
          Back
        </PrimaryButton>
      </Centered>
    );
  }
  if (!me) return <Join trip={trip} store={store} uid={uid} />;

  return (
    <TripDataProvider store={store} uid={uid} trip={trip} me={me} tripPending={meta.pending}>
      <Shell tab={props.tab} query={props.query} />
    </TripDataProvider>
  );
}

function subtitle(startDate: string) {
  if (!startDate) return '';
  const today = todayLocal();
  const diff = daysBetween(today, startDate);
  if (diff > 1) return `${diff} days to go`;
  if (diff === 1) return 'leaving tomorrow!';
  if (diff === 0) return 'day 1, have fun';
  return `day ${1 - diff} of the trip`;
}

function Shell({ tab, query }: { tab: Tab; query: URLSearchParams }) {
  const { trip, me, online, pending } = useTripData();
  const [sheet, setSheet] = useState<SheetState>(null);
  const title = tab === 'home' ? trip.name : tab === 'activity' ? 'Activity' : 'Settings';

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  return (
    <SheetCtx.Provider value={setSheet}>
      <OfflinePill online={online} pending={pending} />
      <div className="pt-safe mx-auto max-w-[480px] px-4 pb-[calc(env(safe-area-inset-bottom)+7rem)]">
        <header className="flex items-center justify-between gap-3 pt-5 pb-4">
          <div className="min-w-0">
            <p className="font-hand text-xl leading-none text-sage">
              {trip.id === 'demo' ? 'demo trip · ' : ''}
              {subtitle(trip.startDate)}
            </p>
            <h1 className="truncate text-3xl leading-tight font-semibold">{title}</h1>
          </div>
          <button onClick={() => setSheet({ kind: 'profile', memberId: me.id })} aria-label="Your profile" className="shrink-0 rounded-full">
            <Avatar avatar={me.avatar} size={48} animated />
          </button>
        </header>
        {tab === 'home' && <Home />}
        {tab === 'activity' && <Activity initialCat={query.get('cat')} />}
        {tab === 'settings' && <Settings />}
      </div>
      {tab !== 'settings' && <Fab onClick={() => setSheet({ kind: 'expense' })} />}
      <TabBar tripId={trip.id} active={tab} />
      {sheet?.kind === 'expense' && <ExpenseSheet expense={sheet.expense} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'settle' && <SettleSheet settlement={sheet.settlement} transfer={sheet.transfer} onClose={() => setSheet(null)} />}
      {sheet?.kind === 'profile' && <ProfileSheet memberId={sheet.memberId} onClose={() => setSheet(null)} />}
    </SheetCtx.Provider>
  );
}
