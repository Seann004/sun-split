/** ISO 4217 code, e.g. "MYR", "JPY". */
export type Currency = string;
export type CategoryId =
  | 'food'
  | 'transport'
  | 'flights'
  | 'activities'
  | 'shopping'
  | 'stay'
  | 'fees'
  | 'others';
export type SplitType = 'equal' | 'exact' | 'full' | 'personal';
/** A refund is money coming back (e.g. tax-free refund); it reduces spending and flips who owes. */
export type ExpenseKind = 'expense' | 'refund';

export interface Avatar {
  shape: string;
  color: string;
}

export interface Member {
  id: string;
  name: string;
  uids: string[];
  avatar?: Avatar;
}

export interface Trip {
  id: string;
  name: string;
  members: Member[];
  memberUids: string[];
  /** Currency balances are shown in, e.g. "MYR". */
  homeCurrency: Currency;
  /** Currency spent at the destination, e.g. "JPY". Same as home for a local trip. */
  tripCurrency: Currency;
  /** 1 tripCurrency = rate homeCurrency. */
  rate: number;
  startDate: string;
  createdAt: number;
}

export interface Expense {
  id: string;
  description: string;
  /** Minor units of `currency` (yen, sen, cents). */
  amount: number;
  currency: Currency;
  category: CategoryId;
  paidBy: string;
  splitType: SplitType;
  /** Member id -> share in minor units of the same currency. Sums to amount. */
  shares: Record<string, number>;
  date: string;
  note?: string;
  /** Defaults to 'expense'. */
  kind?: ExpenseKind;
  /** What a card actually charged in the home currency (minor units). Overrides the trip rate for this expense. */
  homeAmount?: number | null;
  /** Who the split covers. Missing = everyone. */
  splitAmong?: string[];
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface Settlement {
  id: string;
  from: string;
  to: string;
  amount: number;
  currency: Currency;
  date: string;
  createdAt: number;
}

export type ExpenseInput = Omit<Expense, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>;
export type SettlementInput = Omit<Settlement, 'id' | 'createdAt'>;
export type TripPatch = Partial<
  Pick<Trip, 'name' | 'members' | 'memberUids' | 'rate' | 'startDate' | 'homeCurrency' | 'tripCurrency'>
>;
