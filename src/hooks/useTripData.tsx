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

  useEffect(() => {
    const log = (e: Error) => console.error(e);
    const a = store.watchExpenses((xs, m) => {
      setExpenses(xs);
      setExpMeta(m);
    }, log);
    const b = store.watchSettlements((xs, m) => {
      setSettlements(xs);
      setSetMeta(m);
    }, log);
    return () => {
      a();
      b();
    };
  }, [store]);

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
