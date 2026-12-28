import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ReportColumn<T> {
  title: string;
  cell: (row: T) => ReactNode;
  /** Numbers stand at the right. */
  number?: boolean;
  /** Left out on narrow screens: from which width it is shown. */
  from?: 'md' | 'lg';
}
interface ReportTableProps<T> {
  title: string;
  hint?: string;
  columns: ReportColumn<T>[];
  rows: T[];
  keyOf: (row: T) => string;
  /** One cell for each column. */
  total?: ReactNode[];
}

const SHOWN = { md: 'hidden md:table-cell', lg: 'hidden lg:table-cell' };

export function ReportTable<T>({ title, hint, columns, rows, keyOf, total }: ReportTableProps<T>) {
  /** The one that starts the row when the first is left out. */
  const second = columns[0]?.from ? columns[1] : undefined;
  const look = (column: ReportColumn<T>) => cn('px-3 py-3 align-top first:ps-4 last:pe-4 first:md:ps-6 last:md:pe-6', column.number ? 'text-end tabular-nums' : 'text-start', column === second && 'max-md:ps-4', column.from && SHOWN[column.from]);
  return (
    <section className="flex flex-col gap-3">
      <div className="px-4 md:px-6"><h2 className="font-semibold">{title}</h2>{hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}</div>
      <table aria-label={title} className="w-full border-t border-line text-sm">
        <thead className="border-b border-line text-xs text-muted"><tr>{columns.map((column) => <th key={column.title} scope="col" className={look(column)}>{column.title}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={keyOf(row)} className="border-b border-line hover:bg-page">{columns.map((column) => <td key={column.title} className={look(column)}>{column.cell(row)}</td>)}</tr>)}</tbody>
        {total && <tfoot className="border-b border-line font-semibold"><tr>{columns.map((column, i) => <td key={column.title} className={look(column)}>{total[i]}</td>)}</tr></tfoot>}
      </table>
    </section>
  );
}

/** The answer of a report first, then the numbers around it. */
export function ReportAnswer({ value, text, facts }: { value: string; text: string; facts: { label: string; value: string }[] }) {
  return (
    <section aria-label="Summary" className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 px-4 md:px-6">
      <div className="min-w-0">
        <p className="text-4xl font-semibold tracking-tight break-words tabular-nums md:text-5xl">{value}</p>
        <p className="mt-1 text-muted">{text}</p>
      </div>
      {facts.length > 0 && (
        <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          {facts.map((fact) => <div key={fact.label}><dt className="text-muted">{fact.label}</dt><dd className="font-semibold tabular-nums">{fact.value}</dd></div>)}
        </dl>
      )}
    </section>
  );
}
