import { addDays, addMonths, startOfMonth } from '@/utils/date';
import type { SalesReport } from '../services/reports.service';

const MOST_DAYS = 62;

export interface Bar {
  /** The day, or the first day of the month. */
  date: string;
  net: number;
  bills: number;
}

/** One bar for each day, also for days without sales. Long times get one bar for each month. */
export function barsOf(days: SalesReport['days'], from: string, to: string): { unit: 'day' | 'month'; bars: Bar[] } {
  const monthly = addDays(from, MOST_DAYS) <= to;
  const next = (date: string) => (monthly ? addMonths(date, 1) : addDays(date, 1));
  const bars = new Map<string, Bar>();
  for (let date = monthly ? startOfMonth(from) : from; date <= to; date = next(date)) bars.set(date, { date, net: 0, bills: 0 });
  for (const { date, net, bills } of days) {
    const bar = bars.get(monthly ? startOfMonth(date) : date);
    if (!bar) continue;
    bar.net += net;
    bar.bills += bills;
  }
  return { unit: monthly ? 'month' : 'day', bars: [...bars.values()] };
}

/** Round numbers for the scale, always with 0: 0, 200, 400, 600. */
export function ticksOf(values: number[]) {
  const [low, high] = [Math.min(0, ...values), Math.max(0, ...values)];
  const rough = (high - low) / 3 || 1;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 5].find((times) => times * power >= rough) ?? 10) * power;
  const first = Math.floor(low / step);
  const last = Math.max(Math.ceil(high / step), first + 1);
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step);
}
