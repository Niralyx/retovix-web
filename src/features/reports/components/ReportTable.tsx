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
  const look = ({ number, from }: ReportColumn<T>) => cn('px-3 py-3 align-top first:md:ps-6 last:md:pe-6', number ? 'text-end tabular-nums' : 'text-start', from && SHOWN[from]);
  return (
    <section className="flex flex-col gap-3">
      <div className="px-3 md:px-6"><h2 className="text-base font-medium">{title}</h2>{hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}</div>
      <table aria-label={title} className="w-full border-t border-line text-sm">
        <thead className="border-b border-line bg-page text-xs text-muted uppercase"><tr>{columns.map((column) => <th key={column.title} scope="col" className={look(column)}>{column.title}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={keyOf(row)} className="border-b border-line hover:bg-page">{columns.map((column) => <td key={column.title} className={look(column)}>{column.cell(row)}</td>)}</tr>)}</tbody>
        {total && <tfoot className="border-b border-line font-semibold"><tr>{columns.map((column, i) => <td key={column.title} className={look(column)}>{total[i]}</td>)}</tr></tfoot>}
      </table>
    </section>
  );
}

/** The most important numbers of a report. */
export function ReportSums({ sums }: { sums: { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 px-3 text-sm md:px-6 lg:grid-cols-4">
      {sums.map(({ label, value }) => <div key={label} className="rounded-md border border-line p-4"><dt className="text-muted">{label}</dt><dd className="mt-1 text-lg font-semibold break-words tabular-nums">{value}</dd></div>)}
    </dl>
  );
}
