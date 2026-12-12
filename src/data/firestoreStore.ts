import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type DocumentData,
  type DocumentSnapshot,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { defaultAvatar } from '../constants/avatars';
import { getDb } from '../firebase';
import { randomId } from '../lib/util';
import type { Expense, Settlement, Trip } from '../types';
import { clean, sortExpenses, withMemberClaim, type NewTrip, type TripStore } from './TripStore';

const OPTS = { serverTimestamps: 'estimate' } as const;
const millis = (v: unknown) =>
  v && typeof (v as { toMillis?: () => number }).toMillis === 'function'
    ? (v as { toMillis: () => number }).toMillis()
    : Date.now();

function toTrip(s: DocumentSnapshot<DocumentData>): Trip | null {
  if (!s.exists()) return null;
  const d = s.data(OPTS);
  return {
    id: s.id,
    name: d.name ?? 'Trip',
    members: (d.members ?? []).map((m: DocumentData, i: number) => ({
      id: m.id,
      name: m.name,
      uids: m.uids ?? [],
      avatar: m.avatar ?? defaultAvatar(i),
    })),
    memberUids: d.memberUids ?? [],
    // Trips made before multi-currency support were JPY spending, MYR balances.
    homeCurrency: d.homeCurrency ?? 'MYR',
    tripCurrency: d.tripCurrency ?? 'JPY',
    rate: Number(d.rate ?? d.rateJpyToMyr) || 1,
    startDate: d.startDate ?? '',
    createdAt: millis(d.createdAt),
  };
}

function toExpense(s: QueryDocumentSnapshot<DocumentData>): Expense {
  const d = s.data(OPTS);
  return {
    id: s.id,
    description: d.description ?? '',
    amount: d.amount,
    currency: d.currency,
    category: d.category,
    paidBy: d.paidBy,
    splitType: d.splitType,
    shares: d.shares ?? {},
    date: d.date,
    note: d.note ?? '',
    kind: d.kind ?? 'expense',
    homeAmount: d.homeAmount ?? null,
    splitAmong: d.splitAmong,
    createdBy: d.createdBy ?? '',
    createdAt: millis(d.createdAt),
    updatedAt: millis(d.updatedAt),
  };
}

function toSettlement(s: QueryDocumentSnapshot<DocumentData>): Settlement {
  const d = s.data(OPTS);
  return {
    id: s.id,
    from: d.from,
    to: d.to,
    amount: d.amount,
    currency: d.currency,
    date: d.date,
    createdAt: millis(d.createdAt),
  };
}

export async function createFirestoreTrip(t: NewTrip, uid: string): Promise<string> {
  const db = getDb();
  const id = randomId(20);
  const write = setDoc(doc(db, 'trips', id), {
    name: t.name,
    members: [t.myName, ...t.otherNames].map((name, i) => ({
      id: randomId(8),
      name,
      uids: i === 0 ? [uid] : [],
      avatar: defaultAvatar(i),
    })),
    memberUids: [uid],
    homeCurrency: t.homeCurrency,
    tripCurrency: t.tripCurrency,
    rate: t.homeCurrency === t.tripCurrency ? 1 : t.rate,
    startDate: t.startDate,
    createdAt: serverTimestamp(),
  });
  // Offline writes only resolve after sync; don't block on them.
  write.catch((e) => console.error('createTrip', e));
  return id;
}

export function firestoreStore(tripId: string): TripStore {
  const db = getDb();
  const tripRef = doc(db, 'trips', tripId);
  const expCol = collection(tripRef, 'expenses');
  const setCol = collection(tripRef, 'settlements');
  const meta = { includeMetadataChanges: true };

  return {
    tripId,
    watchTrip: (cb, onErr) =>
      onSnapshot(
        tripRef,
        meta,
        (s) => cb(toTrip(s), { pending: s.metadata.hasPendingWrites, fromCache: s.metadata.fromCache }),
        onErr,
      ),
    watchExpenses: (cb, onErr) =>
      onSnapshot(
        expCol,
        meta,
        (q) =>
          cb(sortExpenses(q.docs.map(toExpense)), {
            pending: q.metadata.hasPendingWrites,
            fromCache: q.metadata.fromCache,
          }),
        onErr,
      ),
    watchSettlements: (cb, onErr) =>
      onSnapshot(
        setCol,
        meta,
        (q) =>
          cb(sortExpenses(q.docs.map(toSettlement)), {
            pending: q.metadata.hasPendingWrites,
            fromCache: q.metadata.fromCache,
          }),
        onErr,
      ),
    updateTrip: async (patch) => {
      updateDoc(tripRef, patch).catch((e) => console.error('updateTrip', e));
    },
    joinAs: async (memberId, uid) => {
      await runTransaction(db, async (tx) => {
        const trip = toTrip(await tx.get(tripRef));
        if (!trip) throw new Error('Trip not found');
        tx.update(tripRef, withMemberClaim(trip, memberId, uid));
      });
    },
    addExpense: async (input, uid) => {
      setDoc(doc(expCol), {
        ...clean(input),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((e) => console.error('addExpense', e));
    },
    updateExpense: async (id, input) => {
      updateDoc(doc(expCol, id), {
        ...clean(input),
        kind: input.kind ?? 'expense',
        homeAmount: input.homeAmount ?? null,
        splitAmong: input.splitAmong ?? deleteField(),
        updatedAt: serverTimestamp(),
      }).catch((e) => console.error('updateExpense', e));
    },
    deleteExpense: async (id) => {
      deleteDoc(doc(expCol, id)).catch((e) => console.error('deleteExpense', e));
    },
    restoreExpense: async (e) => {
      const { id, createdAt, ...rest } = e;
      setDoc(doc(expCol, id), {
        ...clean(rest),
        createdAt: Timestamp.fromMillis(createdAt),
        updatedAt: serverTimestamp(),
      }).catch((err) => console.error('restoreExpense', err));
    },
    addSettlement: async (input) => {
      setDoc(doc(setCol), { ...input, createdAt: serverTimestamp() }).catch((e) =>
        console.error('addSettlement', e),
      );
    },
    updateSettlement: async (id, input) => {
      updateDoc(doc(setCol, id), { ...input }).catch((e) => console.error('updateSettlement', e));
    },
    deleteSettlement: async (id) => {
      deleteDoc(doc(setCol, id)).catch((e) => console.error('deleteSettlement', e));
    },
    restoreSettlement: async (st) => {
      const { id, createdAt, ...rest } = st;
      setDoc(doc(setCol, id), { ...rest, createdAt: Timestamp.fromMillis(createdAt) }).catch((err) =>
        console.error('restoreSettlement', err),
      );
    },
  };
}
