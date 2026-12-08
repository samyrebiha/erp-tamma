export type PeriodPreset =
  | 'all'
  | 'this_month'
  | 'last_month'
  | 'last_3_months'
  | 'last_6_months'
  | 'this_year'
  | 'custom_month'
  | 'custom_range';

export interface PeriodFilterOptions {
  preset: PeriodPreset;
  customMonth?: string; // YYYY-MM
  dateFrom?: string; // YYYY-MM-DD
  dateTo?: string; // YYYY-MM-DD
}

export function getMonthKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function getArabicMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat('ar-DZ', { month: 'short', year: 'numeric' }).format(d);
}

export function getArabicShortMonth(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat('ar-DZ', { month: 'short' }).format(d);
}

export function isDateInPeriod(dateStr: string | undefined | null, opts: PeriodFilterOptions): boolean {
  if (!dateStr) return opts.preset === 'all';
  const day = dateStr.slice(0, 10);

  if (opts.preset === 'all') return true;

  const now = new Date();
  if (opts.preset === 'this_month') {
    return day.startsWith(getMonthKey(now));
  }
  if (opts.preset === 'last_month') {
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return day.startsWith(getMonthKey(prev));
  }
  if (opts.preset === 'this_year') {
    return day.startsWith(String(now.getFullYear()));
  }
  if (opts.preset === 'last_3_months') {
    const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
    const startKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-01`;
    return day >= startKey;
  }
  if (opts.preset === 'last_6_months') {
    const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const startKey = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-01`;
    return day >= startKey;
  }
  if (opts.preset === 'custom_month') {
    return opts.customMonth ? day.startsWith(opts.customMonth) : true;
  }
  if (opts.preset === 'custom_range') {
    if (opts.dateFrom && day < opts.dateFrom) return false;
    if (opts.dateTo && day > opts.dateTo) return false;
    return true;
  }
  return true;
}

export function getRecentMonthKeys(count: number = 6): string[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(getMonthKey(d));
  }
  return keys;
}

export interface TrendResult {
  pct: number | null;
  direction: 'up' | 'down' | 'flat';
  label: string;
}

export function calcTrend(currentVal: number, previousVal: number): TrendResult {
  if (previousVal <= 0 && currentVal <= 0) {
    return { pct: 0, direction: 'flat', label: '0%' };
  }
  if (previousVal <= 0 && currentVal > 0) {
    return { pct: 100, direction: 'up', label: '+100%' };
  }
  const diffPct = ((currentVal - previousVal) / Math.abs(previousVal)) * 100;
  const rounded = Math.round(diffPct);
  if (rounded > 0) return { pct: rounded, direction: 'up', label: `+${rounded}%` };
  if (rounded < 0) return { pct: rounded, direction: 'down', label: `${rounded}%` };
  return { pct: 0, direction: 'flat', label: '0%' };
}

export function formatMillionsCompact(val: number): string {
  if (!val) return '0';
  const abs = Math.abs(val);
  if (abs >= 1000000) {
    const m = val / 1000000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M د.ج`;
  }
  if (abs >= 1000) {
    return `${Math.round(val / 1000)}K`;
  }
  return String(val);
}

