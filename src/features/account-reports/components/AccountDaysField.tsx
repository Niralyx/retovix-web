import { DatePicker, DateRangePicker } from '@/components/ui/fields';
import { presetsOf } from '@/features/reports/utils/presets';
import type { AccountDays } from '../hooks/useAccountDays';

/** First and last day of a report. */
export function AccountDaysField({ state: { days, today, change } }: { state: AccountDays }) {
  return (
    <DateRangePicker
      label="Days" hideLabel placeholder="Choose days" className="w-full sm:w-72" max={today} presets={presetsOf(today)} value={{ start: days?.from ?? null, end: days?.to ?? null }}
      onChange={({ start, end }) => { if (start && end) change({ from: start, to: end }); }}
    />
  );
}

/** The one day of a report, since the accounts began. */
export function AccountDayField({ state: { day, today, startDate, change } }: { state: AccountDays }) {
  return <DatePicker label="On" hideLabel className="w-full sm:w-48" min={startDate ?? today} max={today} value={day} onChange={(date) => { if (date) change({ date }); }} />;
}
