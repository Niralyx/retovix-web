import type { ReactNode } from 'react';

/** More rows make the page slow; the download has all of them. */
export const SHOWN_ROWS = 100;
const cell = 'px-3 py-2.5 text-start align-top';

/** The first rows of a list, and how many more there are. */
export function RowsTable<T extends { row: number }>({ headings, rows, cells }: { headings: string[]; rows: T[]; cells: (row: T) => ReactNode[] }) {
  return (
    <div className="mb-4">
      <div className="scrollbar-slim overflow-x-auto rounded-md border border-line">
        <table className="w-full">
          <thead className="bg-page text-xs text-muted uppercase">
            <tr>{['Row', ...headings].map((heading) => <th key={heading} scope="col" className={cell}>{heading}</th>)}</tr>
          </thead>
          <tbody>
            {rows.slice(0, SHOWN_ROWS).map((row) => (
              <tr key={row.row} className="border-t border-line">
                <td className={cell}>{row.row}</td>
                {cells(row).map((content, i) => <td key={headings[i]} className={`${cell} max-w-96 break-words`}>{content}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > SHOWN_ROWS && <p className="pt-2 text-muted">And {rows.length - SHOWN_ROWS} more.</p>}
    </div>
  );
}
