import { formatIso, type IsoDate } from '@/utils/date';

/** The ones the server accepts. */
const DATE_FORMATS = ['dd MMM yyyy', 'dd/MM/yyyy', 'dd-MM-yyyy', 'dd.MM.yyyy', 'EEE, dd MMM yyyy', 'MM/dd/yyyy', 'MMM dd, yyyy', 'yyyy-MM-dd'];

export function formatPattern(iso: IsoDate, pattern: string) {
  const [year = '', month = '', day = ''] = iso.split('-');
  const parts: Record<string, string> = {
    yyyy: year, MM: month, dd: day,
    MMM: formatIso(iso, 'en-US', { month: 'short' }), EEE: formatIso(iso, 'en-US', { weekday: 'short' }),
  };
  return pattern.replace(/yyyy|MMM|MM|dd|EEE/g, (part) => parts[part] ?? part);
}

/** Each format with a date as its example. */
export const dateFormatOptions = (example: IsoDate) =>
  DATE_FORMATS.map((pattern) => ({ value: pattern, label: `${pattern} [ ${formatPattern(example, pattern)} ]` }));
