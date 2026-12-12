import { defaultAvatar } from '../constants/avatars';
import { toLocalDateString } from '../lib/date';
import { buildShares } from '../lib/split';
import { randomId } from '../lib/util';
import type { CategoryId, Currency, Expense, Settlement, SplitType, Trip } from '../types';
import { sortExpenses, withMemberClaim, type TripStore } from './TripStore';

/** Demo mode: same API as Firestore, kept in localStorage on this device only. */
export const DEMO_ID = 'demo';
export const DEMO_UID = 'demo-uid';
const KEY = 'sunsplit.demo.v3';

interface DemoState {
  trip: Trip;
  expenses: Expense[];
  settlements: Settlement[];
}

function seed(): DemoState {
  const start = new Date();
  start.setDate(start.getDate() - 3);
  const d = (offset: number) => {
    const x = new Date(start);
    x.setDate(x.getDate() + offset);
    return toLocalDateString(x);
  };
  const trip: Trip = {
    id: DEMO_ID,
    name: 'Tokyo → Osaka',
    members: [
      { id: 'me', name: 'Sean', uids: [DEMO_UID], avatar: { shape: 'clover', color: '#F2B544' } },
      { id: 'p', name: 'Mei', uids: [], avatar: { shape: 'ghost', color: '#7FA37A' } },
    ],
    memberUids: [DEMO_UID],
    homeCurrency: 'MYR',
    tripCurrency: 'JPY',
    rate: 0.028,
    startDate: d(0),
    createdAt: Date.now(),
  };
  const ids = ['me', 'p'];
  let i = 0;
  const mk = (
    description: string,
    amount: number,
    currency: Currency,
    category: CategoryId,
    paidBy: string,
    date: string,
    splitType: SplitType = 'equal',
  ): Expense => ({
    id: randomId(10),
    description,
    amount,
    currency,
    category,
    paidBy,
    splitType,
    shares: buildShares(splitType, amount, ids, paidBy)!,
    date,
    createdBy: DEMO_UID,
    createdAt: Date.now() + ++i,
    updatedAt: Date.now() + i,
  });
  return {
    trip,
    expenses: [
      mk('AirAsia KUL → NRT', 128000, 'MYR', 'flights', 'me', d(-60)),
      mk('Scoot KIX → SIN → KUL', 96000, 'MYR', 'flights', 'p', d(-58)),
      mk('Osaka hotel, 5 nights', 142000, 'MYR', 'stay', 'p', d(-40)),
      mk('Travel insurance', 9800, 'MYR', 'fees', 'me', d(-10)),
      mk('Access Express to Asakusa', 2552, 'JPY', 'transport', 'me', d(0)),
      mk('Ichiran ramen', 2580, 'JPY', 'food', 'p', d(0)),
      mk('Kimono rental, VASARA', 7260, 'JPY', 'activities', 'me', d(1)),
      mk('Konbini breakfast', 1240, 'JPY', 'food', 'p', d(1)),
      mk('Mt Fuji day tour', 19800, 'JPY', 'activities', 'p', d(2)),
      mk('Hand warmers', 880, 'JPY', 'others', 'me', d(2), 'personal'),
      mk('Night bus to Kyoto', 6000, 'JPY', 'stay', 'me', d(3)),
      mk('Uniqlo Heattech', 3980, 'JPY', 'shopping', 'p', d(3), 'personal'),
      { ...mk('Tax-free refund', 398, 'JPY', 'shopping', 'p', d(3), 'personal'), kind: 'refund' },
      { ...mk('Shinkansen (card)', 14720, 'JPY', 'transport', 'me', d(3)), homeAmount: 42390 },
    ],
    settlements: [],
  };
}

function load(): DemoState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // fall through
  }
  return seed();
}

export function resetDemo() {
  localStorage.removeItem(KEY);
}

export function memoryStore(): TripStore {
  let state = load();
  const listeners = new Set<() => void>();
  const meta = { pending: false, fromCache: false };
  const commit = (next: DemoState) => {
    state = next;
    localStorage.setItem(KEY, JSON.stringify(state));
    listeners.forEach((l) => l());
  };
  const watch =
    <T,>(get: () => T) =>
    (cb: (v: T, m: typeof meta) => void) => {
      const l = () => cb(get(), meta);
      listeners.add(l);
      queueMicrotask(l);
      return () => void listeners.delete(l);
    };

  return {
    tripId: DEMO_ID,
    watchTrip: watch(() => ({
      ...state.trip,
      members: state.trip.members.map((m, i) => ({ ...m, avatar: m.avatar ?? defaultAvatar(i) })),
    })),
    watchExpenses: watch(() => sortExpenses(state.expenses)),
    watchSettlements: watch(() => sortExpenses(state.settlements)),
    updateTrip: async (patch) => commit({ ...state, trip: { ...state.trip, ...patch } }),
    joinAs: async (memberId, uid) =>
      commit({ ...state, trip: { ...state.trip, ...withMemberClaim(state.trip, memberId, uid) } }),
    addExpense: async (input, uid) =>
      commit({
        ...state,
        expenses: [
          ...state.expenses,
          { ...input, id: randomId(10), createdBy: uid, createdAt: Date.now(), updatedAt: Date.now() },
        ],
      }),
    updateExpense: async (id, input) =>
      commit({
        ...state,
        expenses: state.expenses.map((e) =>
          e.id === id ? { id, createdBy: e.createdBy, createdAt: e.createdAt, ...input, updatedAt: Date.now() } : e,
        ),
      }),
    deleteExpense: async (id) => commit({ ...state, expenses: state.expenses.filter((e) => e.id !== id) }),
    restoreExpense: async (e) => commit({ ...state, expenses: [...state.expenses.filter((x) => x.id !== e.id), e] }),
    addSettlement: async (input) =>
      commit({
        ...state,
        settlements: [...state.settlements, { ...input, id: randomId(10), createdAt: Date.now() }],
      }),
    updateSettlement: async (id, input) =>
      commit({ ...state, settlements: state.settlements.map((s) => (s.id === id ? { ...s, ...input } : s)) }),
    deleteSettlement: async (id) =>
      commit({ ...state, settlements: state.settlements.filter((s) => s.id !== id) }),
    restoreSettlement: async (st) =>
      commit({ ...state, settlements: [...state.settlements.filter((x) => x.id !== st.id), st] }),
  };
}
