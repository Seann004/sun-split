/** 1 `from` in `to`. Tries ECB rates first, then a wider free source. Throws on failure. */
export async function fetchRate(from: string, to: string): Promise<number> {
  if (from === to) return 1;
  const sources: [string, (d: any) => number][] = [
    [`https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`, (d) => d?.rates?.[to]],
    [`https://open.er-api.com/v6/latest/${from}`, (d) => d?.rates?.[to]],
    [`https://api.frankfurter.app/latest?from=${from}&to=${to}`, (d) => d?.rates?.[to]],
  ];
  for (const [url, pick] of sources) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const r = Number(pick(await res.json()));
      if (r > 0) return Number(r.toPrecision(6));
    } catch {
      // try next
    }
  }
  throw new Error('Could not get rate');
}
