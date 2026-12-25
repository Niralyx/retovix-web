import { addDays, addMonths, formatIso, startOfMonth } from '@/utils/date';

const nameOf = (date: string) => formatIso(date, 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** "on 25 Dec 2026", "from 1 Dec 2026 to 25 Dec 2026". */
export const daysText = ({ from, to }: { from: string; to: string }) => (from === to ? `on ${nameOf(from)}` : `from ${nameOf(from)} to ${nameOf(to)}`);

/** Days that are asked for often. */
export function presetsOf(today: string) {
  const month = startOfMonth(today);
  const yesterday = addDays(today, -1);
  return [
    { label: 'Today', range: { start: today, end: today } },
    { label: 'Yesterday', range: { start: yesterday, end: yesterday } },
    { label: 'Last 7 days', range: { start: addDays(today, -6), end: today } },
    { label: 'This month', range: { start: month, end: today } },
    { label: 'Last month', range: { start: addMonths(month, -1), end: addDays(month, -1) } },
    { label: 'Last 3 months', range: { start: addMonths(month, -3), end: addDays(month, -1) } },
  ];
}
