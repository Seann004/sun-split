import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, runTransaction } from 'firebase/firestore';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';

let env: RulesTestEnvironment;
const trip = {
  name: 'T',
  members: [
    { id: 'a', name: 'A', uids: ['uidA'] },
    { id: 'b', name: 'B', uids: [] as string[] },
  ],
  memberUids: ['uidA'],
  rateJpyToMyr: 0.03,
  startDate: '2027-02-20',
};

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-sunsplit',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await assertSucceeds(setDoc(doc(env.authenticatedContext('uidA').firestore(), 'trips/t1'), { ...trip, createdAt: serverTimestamp() }));
});

const joined = {
  members: [trip.members[0], { ...trip.members[1], uids: ['uidB'] }],
  memberUids: ['uidA', 'uidB'],
};

describe('rules', () => {
  it('anyone signed in can read a trip, not anonymous-less', async () => {
    await assertSucceeds(getDoc(doc(env.authenticatedContext('uidB').firestore(), 'trips/t1')));
    await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'trips/t1')));
  });

  it('a new user can join by adding only their uid', async () => {
    await assertSucceeds(updateDoc(doc(env.authenticatedContext('uidB').firestore(), 'trips/t1'), joined));
  });

  it('a new user can join with a transaction', async () => {
    const db = env.authenticatedContext('uidB').firestore();
    await assertSucceeds(
      runTransaction(db, async (tx) => {
        await tx.get(doc(db, 'trips/t1'));
        tx.update(doc(db, 'trips/t1'), joined);
      }),
    );
  });

  it('a joiner cannot change other fields', async () => {
    await assertFails(updateDoc(doc(env.authenticatedContext('uidB').firestore(), 'trips/t1'), { ...joined, rateJpyToMyr: 1 }));
  });

  const expense = {
    description: 'Ramen',
    amount: 1200,
    currency: 'JPY',
    category: 'food',
    paidBy: 'a',
    splitType: 'equal',
    shares: { a: 600, b: 600 },
    date: '2027-02-28',
    note: '',
    kind: 'expense',
    homeAmount: null,
    createdBy: 'uidA',
  };

  it('a non-member cannot read or write expenses; a member can', async () => {
    await assertFails(getDoc(doc(env.authenticatedContext('uidB').firestore(), 'trips/t1/expenses/e1')));
    await assertFails(setDoc(doc(env.authenticatedContext('uidB').firestore(), 'trips/t1/expenses/e1'), expense));
    await assertSucceeds(setDoc(doc(env.authenticatedContext('uidA').firestore(), 'trips/t1/expenses/e1'), expense));
  });

  it('rejects badly shaped expenses and payments', async () => {
    const db = env.authenticatedContext('uidA').firestore();
    await assertFails(setDoc(doc(db, 'trips/t1/expenses/x1'), { ...expense, amount: 12.5 }));
    await assertFails(setDoc(doc(db, 'trips/t1/expenses/x2'), { ...expense, amount: -5 }));
    await assertFails(setDoc(doc(db, 'trips/t1/expenses/x3'), { ...expense, category: 'gambling' }));
    await assertFails(setDoc(doc(db, 'trips/t1/expenses/x4'), { ...expense, date: 'tomorrow' }));
    await assertFails(setDoc(doc(db, 'trips/t1/expenses/x5'), { ...expense, kind: 'gift' }));
    await assertSucceeds(setDoc(doc(db, 'trips/t1/expenses/x6'), { ...expense, kind: 'refund', homeAmount: 3500, splitAmong: ['a'] }));
    const pay = { from: 'b', to: 'a', amount: 500, currency: 'MYR', date: '2027-03-01' };
    await assertSucceeds(setDoc(doc(db, 'trips/t1/settlements/s1'), pay));
    await assertFails(setDoc(doc(db, 'trips/t1/settlements/s2'), { ...pay, to: 'b' }));
  });
});
