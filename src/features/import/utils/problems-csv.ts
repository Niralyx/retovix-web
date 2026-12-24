import { toCsv } from '@/utils/parse-csv';
import type { ImportJob, ImportValue } from '../types/import.types';

/** The rows that were not imported, with the headings that are found again on the next import. */
export function problemsCsv({ fields, decimal, problems }: Pick<ImportJob, 'fields' | 'decimal' | 'problems'>): string {
  const write = (value: ImportValue | undefined, choices: Record<string, string> = {}) => {
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'number') return String(value).replace('.', decimal);
    return value === undefined ? '' : (choices[value] ?? value);
  };
  return toCsv([
    [...fields.map(({ label }) => label), 'Problem'],
    ...problems.map(({ values, message }) => [...fields.map(({ key, choices }) => write(values[key], choices)), message]),
  ]);
}
