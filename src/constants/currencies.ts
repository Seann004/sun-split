export interface CurrencyInfo {
  code: string;
  name: string;
  flag: string;
  symbol: string;
  /** Override for currencies whose coins are never used in practice. */
  decimals?: number;
}

export const CURRENCIES: CurrencyInfo[] = [
  { code: 'MYR', name: 'Malaysian Ringgit', flag: '🇲🇾', symbol: 'RM' },
  { code: 'SGD', name: 'Singapore Dollar', flag: '🇸🇬', symbol: 'S$' },
  { code: 'JPY', name: 'Japanese Yen', flag: '🇯🇵', symbol: '¥' },
  { code: 'KRW', name: 'Korean Won', flag: '🇰🇷', symbol: '₩' },
  { code: 'THB', name: 'Thai Baht', flag: '🇹🇭', symbol: '฿' },
  { code: 'IDR', name: 'Indonesian Rupiah', flag: '🇮🇩', symbol: 'Rp', decimals: 0 },
  { code: 'VND', name: 'Vietnamese Dong', flag: '🇻🇳', symbol: '₫' },
  { code: 'PHP', name: 'Philippine Peso', flag: '🇵🇭', symbol: '₱' },
  { code: 'CNY', name: 'Chinese Yuan', flag: '🇨🇳', symbol: 'CN¥' },
  { code: 'HKD', name: 'Hong Kong Dollar', flag: '🇭🇰', symbol: 'HK$' },
  { code: 'TWD', name: 'Taiwan Dollar', flag: '🇹🇼', symbol: 'NT$', decimals: 0 },
  { code: 'INR', name: 'Indian Rupee', flag: '🇮🇳', symbol: '₹' },
  { code: 'AUD', name: 'Australian Dollar', flag: '🇦🇺', symbol: 'A$' },
  { code: 'NZD', name: 'New Zealand Dollar', flag: '🇳🇿', symbol: 'NZ$' },
  { code: 'USD', name: 'US Dollar', flag: '🇺🇸', symbol: 'US$' },
  { code: 'CAD', name: 'Canadian Dollar', flag: '🇨🇦', symbol: 'C$' },
  { code: 'GBP', name: 'British Pound', flag: '🇬🇧', symbol: '£' },
  { code: 'EUR', name: 'Euro', flag: '🇪🇺', symbol: '€' },
  { code: 'CHF', name: 'Swiss Franc', flag: '🇨🇭', symbol: 'CHF ' },
  { code: 'AED', name: 'UAE Dirham', flag: '🇦🇪', symbol: 'AED ' },
  { code: 'SAR', name: 'Saudi Riyal', flag: '🇸🇦', symbol: 'SAR ' },
  { code: 'TRY', name: 'Turkish Lira', flag: '🇹🇷', symbol: '₺' },
  { code: 'BND', name: 'Brunei Dollar', flag: '🇧🇳', symbol: 'B$' },
  { code: 'KHR', name: 'Cambodian Riel', flag: '🇰🇭', symbol: '៛', decimals: 0 },
  { code: 'MXN', name: 'Mexican Peso', flag: '🇲🇽', symbol: 'MX$' },
  { code: 'BRL', name: 'Brazilian Real', flag: '🇧🇷', symbol: 'R$' },
  { code: 'ZAR', name: 'South African Rand', flag: '🇿🇦', symbol: 'R ' },
];

const BY_CODE = new Map(CURRENCIES.map((c) => [c.code, c]));
export const currencyInfo = (code: string): CurrencyInfo =>
  BY_CODE.get(code) ?? { code, name: code, flag: '💱', symbol: `${code} ` };
