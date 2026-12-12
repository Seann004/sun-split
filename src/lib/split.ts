import type { SplitType } from '../types';

export type Shares = Record<string, number>;

const zeros = (ids: string[]): Shares => Object.fromEntries(ids.map((id) => [id, 0]));

function spread(amount: number, among: string[], leftoverTo: string, base: Shares): Shares {
  const shares = { ...base };
  const each = Math.floor(amount / among.length);
  for (const id of among) shares[id] = (shares[id] ?? 0) + each;
  shares[leftoverTo] = (shares[leftoverTo] ?? 0) + amount - each * among.length;
  return shares;
}

/** Everyone in `among` pays the same; leftover yen/cents go to the payer if included. */
export function equalShares(amount: number, memberIds: string[], payerId: string, among: string[] = memberIds): Shares {
  const group = among.length ? among : memberIds;
  const leftoverTo = group.includes(payerId) ? payerId : group[0];
  return spread(amount, group, leftoverTo, zeros(memberIds));
}

/** The payer is owed the full amount by everyone else in `among`. */
export function fullShares(amount: number, memberIds: string[], payerId: string, among: string[] = memberIds): Shares {
  const others = (among.length ? among : memberIds).filter((id) => id !== payerId);
  if (others.length === 0) return personalShares(amount, memberIds, payerId);
  return spread(amount, others, others[0], zeros(memberIds));
}

/** Payer paid for themselves only: no debt. */
export function personalShares(amount: number, memberIds: string[], payerId: string): Shares {
  return { ...zeros(memberIds), [payerId]: amount };
}

export function validateExact(shares: Shares, amount: number): boolean {
  const vals = Object.values(shares);
  if (vals.some((v) => !Number.isInteger(v) || v < 0)) return false;
  return amount > 0 && vals.reduce((a, b) => a + b, 0) === amount;
}

export function buildShares(
  type: SplitType,
  amount: number,
  memberIds: string[],
  payerId: string,
  exact?: Shares,
  among?: string[],
): Shares | null {
  switch (type) {
    case 'equal':
      return equalShares(amount, memberIds, payerId, among);
    case 'full':
      return fullShares(amount, memberIds, payerId, among);
    case 'personal':
      return personalShares(amount, memberIds, payerId);
    case 'exact': {
      if (!exact) return null;
      const shares = { ...zeros(memberIds), ...exact };
      return validateExact(shares, amount) ? shares : null;
    }
  }
}

/** Splits `total` in proportion to `weights`, as whole units that add up exactly (largest remainder). */
export function allocate(total: number, weights: Shares): Shares {
  const entries = Object.entries(weights);
  const sum = entries.reduce((a, [, w]) => a + w, 0);
  if (!sum) return Object.fromEntries(entries.map(([id]) => [id, 0]));
  const raw = entries.map(([id, w]) => ({ id, exact: (total * w) / sum }));
  const out: Shares = Object.fromEntries(raw.map((r) => [r.id, Math.floor(r.exact)]));
  let left = total - Object.values(out).reduce((a, b) => a + b, 0);
  for (const r of [...raw].sort((a, b) => b.exact - Math.floor(b.exact) - (a.exact - Math.floor(a.exact)))) {
    if (left <= 0) break;
    out[r.id] += 1;
    left -= 1;
  }
  return out;
}
