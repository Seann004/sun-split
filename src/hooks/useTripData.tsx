import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { SnapMeta, TripStore } from '../data/TripStore';
import { fxOf, type Fx } from '../lib/money';
import type { Expense, Member, Settlement, Trip } from '../types';
import { useOnline } from './useOnline';

export interface TripData {
  store: TripStore;
  uid: string;
  trip: Trip;
  me: Member;
  others: Member[];
  memberIds: string[];
  fx: Fx;
  expenses: Expense[];
  settlements: Settlement[];
  loaded: boolean;
  pending: boolean;
  online: boolean;
}

const Ctx = createContext<TripData | null>(null);

export function useTripData(): TripData {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTripData outside provider');
  return v;
}

/** Watches the trip document only (used before joining). */
export function useTripDoc(store: TripStore) {
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  const [meta, setMeta] = useState<SnapMeta>({ pending: false, fromCache: false });
  const [error, setError] = useState<Error | null>(null);
  useEffect(() => {
    setTrip(undefined);
    setError(null);
    return store.watchTrip(
      (t, m) => {
        setTrip(t);
        setMeta(m);
      },
      setError,
    );
  }, [store]);
  return { trip, meta, error };
}

/** Provides expenses + settlements once the user is a member. */
export function TripDataProvider(props: {
  store: TripStore;
  uid: string;
  trip: Trip;
  me: Member;
  tripPending: boolean;
  children: ReactNode;
}) {
  const { store, uid, trip, me, tripPending } = props;
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [expMeta, setExpMeta] = useState<SnapMeta | null>(null);
  const [setMeta, setSetMeta] = useState<SnapMeta | null>(null);
  const online = useOnline();
  // A listener that errors (e.g. the trip isn't confirmed on the server yet) stops for good; resubscribe.
  const [expTry, setExpTry] = useState(0);
  const [setTry, setSetTry] = useState(0);

  useEffect(() => {
    let timer: number | undefined;
    const stop = store.watchExpenses(
      (xs, m) => {
        setExpenses(xs);
        setExpMeta(m);
      },
      (e) => {
        console.warn('expenses listener, retrying', e);
        timer = window.setTimeout(() => setExpTry((n) => n + 1), Math.min(1000 * 2 ** expTry, 30000));
      },
    );
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, [store, expTry]);

  useEffect(() => {
    let timer: number | undefined;
    const stop = store.watchSettlements(
      (xs, m) => {
        setSettlements(xs);
        setSetMeta(m);
      },
      (e) => {
        console.warn('settlements listener, retrying', e);
        timer = window.setTimeout(() => setSetTry((n) => n + 1), Math.min(1000 * 2 ** setTry, 30000));
      },
    );
    return () => {
      stop();
      window.clearTimeout(timer);
    };
  }, [store, setTry]);

  const value = useMemo<TripData>(
    () => ({
      store,
      uid,
      trip,
      me,
      others: trip.members.filter((m) => m.id !== me.id),
      memberIds: trip.members.map((m) => m.id),
      fx: fxOf(trip),
      expenses,
      settlements,
      loaded: expMeta !== null && setMeta !== null,
      pending: tripPending || !!expMeta?.pending || !!setMeta?.pending,
      online,
    }),
    [store, uid, trip, me, expenses, settlements, expMeta, setMeta, tripPending, online],
  );

  return <Ctx.Provider value={value}>{props.children}</Ctx.Provider>;
}
