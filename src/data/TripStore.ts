import type { Expense, ExpenseInput, Member, Settlement, SettlementInput, Trip, TripPatch } from '../types';

export interface SnapMeta {
  /** Local writes not yet confirmed by the server. */
  pending: boolean;
  fromCache: boolean;
}

export type Unsub = () => void;
type Watch<T> = (cb: (value: T, meta: SnapMeta) => void, onError: (e: Error) => void) => Unsub;

/**
 * One interface for all reads and writes, so screens do not care whether data
 * lives in Firestore or in memory (demo mode). Writes resolve when stored locally;
 * callers should not wait for them, as offline Firestore writes only resolve after sync.
 */
export interface TripStore {
  readonly tripId: string;
  watchTrip: Watch<Trip | null>;
  watchExpenses: Watch<Expense[]>;
  watchSettlements: Watch<Settlement[]>;
  updateTrip(patch: TripPatch): Promise<void>;
  /** Links this device (uid) to a member, moving it off any other member. */
  joinAs(memberId: string, uid: string): Promise<void>;
  addExpense(input: ExpenseInput, uid: string): Promise<void>;
  updateExpense(id: string, input: ExpenseInput): Promise<void>;
  deleteExpense(id: string): Promise<void>;
  /** Puts back a deleted expense with its original id (Undo). */
  restoreExpense(e: Expense): Promise<void>;
  addSettlement(input: SettlementInput): Promise<void>;
  updateSettlement(id: string, input: SettlementInput): Promise<void>;
  deleteSettlement(id: string): Promise<void>;
  restoreSettlement(s: Settlement): Promise<void>;
}

export interface NewTrip {
  name: string;
  myName: string;
  /** Everyone else on the trip. */
  otherNames: string[];
  homeCurrency: string;
  tripCurrency: string;
  rate: number;
  startDate: string;
}

/** Pure helper shared by both stores. */
export function withMemberClaim(trip: Trip, memberId: string, uid: string) {
  const members: Member[] = trip.members.map((m) => ({
    ...m,
    uids: m.id === memberId ? [...new Set([...m.uids.filter((u) => u !== uid), uid])] : m.uids.filter((u) => u !== uid),
  }));
  const memberUids = trip.memberUids.includes(uid) ? trip.memberUids : [...trip.memberUids, uid];
  return { members, memberUids };
}

export function sortExpenses<T extends { date: string; createdAt: number }>(xs: T[]): T[] {
  return [...xs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

/** Firestore rejects undefined values; drop them. */
export function clean<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
}
