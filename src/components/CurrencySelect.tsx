import { CURRENCIES, currencyInfo } from '../constants/currencies';
import { inputCls } from './ui';

export function CurrencySelect(props: { value: string; onChange: (c: string) => void; disabled?: boolean; id?: string }) {
  const known = CURRENCIES.some((c) => c.code === props.value);
  return (
    <select
      id={props.id}
      value={props.value}
      disabled={props.disabled}
      onChange={(e) => props.onChange(e.target.value)}
      className={`${inputCls} appearance-none font-semibold disabled:opacity-60`}
    >
      {!known && <option value={props.value}>{currencyInfo(props.value).flag} {props.value}</option>}
      {CURRENCIES.map((c) => (
        <option key={c.code} value={c.code}>
          {c.flag} {c.code} · {c.name}
        </option>
      ))}
    </select>
  );
}

/** Best guess of the user's home currency from their time zone. */
export function guessHomeCurrency(): string {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  const map: Record<string, string> = {
    'Asia/Kuala_Lumpur': 'MYR', 'Asia/Kuching': 'MYR', 'Asia/Singapore': 'SGD', 'Asia/Tokyo': 'JPY', 'Asia/Seoul': 'KRW',
    'Asia/Bangkok': 'THB', 'Asia/Jakarta': 'IDR', 'Asia/Manila': 'PHP', 'Asia/Ho_Chi_Minh': 'VND', 'Asia/Hong_Kong': 'HKD',
    'Asia/Taipei': 'TWD', 'Asia/Shanghai': 'CNY', 'Asia/Kolkata': 'INR', 'Asia/Calcutta': 'INR', 'Asia/Dubai': 'AED',
    'Asia/Brunei': 'BND', 'Europe/London': 'GBP', 'Europe/Zurich': 'CHF', 'Europe/Istanbul': 'TRY',
    'Australia/Sydney': 'AUD', 'Australia/Melbourne': 'AUD', 'Australia/Perth': 'AUD', 'Pacific/Auckland': 'NZD',
  };
  if (map[tz]) return map[tz];
  if (tz.startsWith('Europe/')) return 'EUR';
  if (tz.startsWith('America/Toronto') || tz.startsWith('America/Vancouver')) return 'CAD';
  if (tz.startsWith('America/')) return 'USD';
  return 'USD';
}
