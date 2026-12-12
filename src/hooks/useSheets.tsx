import { createContext, useContext } from 'react';
import type { Transfer } from '../lib/balance';
import type { Expense, Settlement } from '../types';

export type SheetState =
  | { kind: 'expense'; expense?: Expense }
  | { kind: 'settle'; settlement?: Settlement; transfer?: Transfer }
  | { kind: 'profile'; memberId: string }
  | null;

export const SheetCtx = createContext<(s: SheetState) => void>(() => {});
export const useOpenSheet = () => useContext(SheetCtx);
