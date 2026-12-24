import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { Alert } from '@/components/ui/alert';
import { Checkbox, Dropdown } from '@/components/ui/fields';
import type { DecimalMark, ImportConfig, ImportMapping, ImportTable } from '../types/import.types';

const DECIMALS = [
  { value: '.' as const, label: '1234567.89', description: 'Commas between the thousands are fine.' },
  { value: ',' as const, label: '1234567,89', description: 'Points between the thousands are fine.' },
];

interface MapStepProps {
  config: ImportConfig;
  fileName: string;
  table: ImportTable;
  mapping: ImportMapping;
  onMapping: (mapping: ImportMapping) => void;
  decimal: DecimalMark;
  onDecimal: (decimal: DecimalMark) => void;
  /** Keeps the chosen columns for the next file. */
  remember: boolean;
  onRemember: (remember: boolean) => void;
  /** Next was pressed while a needed column was missing. */
  showMissing: boolean;
}

export function MapStep({ config, fileName, table: { headings, rows }, mapping, onMapping, decimal, onDecimal, remember, onRemember, showMissing }: MapStepProps) {
  const [editing, setEditing] = useState(false);
  const examples = headings.map((_, i) => String(rows.find(({ cells }) => (cells[i] ?? '') !== '')?.cells[i] ?? ''));
  const options = headings.map((heading, i) => ({ value: i, label: heading }));
  return (
    <div className="flex flex-col gap-6 text-sm">
      <p className="break-words">Your Selected File : <span className="font-medium">{fileName}</span></p>
      <Alert>The best match for each field is already chosen. Check them, and choose the rest.</Alert>
      <section className="rounded-md bg-page p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-medium">Default Data Formats</h2>
          {!editing && (
            <button type="button" onClick={() => setEditing(true)} aria-label="Edit data formats" className="flex min-h-8 items-center gap-1.5 rounded-md px-1 hover:text-primary focus-visible:outline-2 focus-visible:outline-focus">
              <Pencil aria-hidden className="size-3.5 text-primary" />Edit
            </button>
          )}
        </div>
        {editing
          ? <Dropdown className="mt-2 max-w-xs" label="Decimal Format" options={DECIMALS} value={decimal} onChange={(value) => onDecimal(value ?? '.')} />
          : <div className="mt-2"><p className="text-xs text-muted">Decimal Format</p><p className="font-medium">{DECIMALS.find(({ value }) => value === decimal)?.label}</p></div>}
      </section>
      {config.sections.map(({ title, fields }) => (
        <section key={title}>
          <h2 className="mb-2 text-base font-medium">{title}</h2>
          <div aria-hidden className="hidden grid-cols-[14rem_minmax(0,28rem)_1fr] gap-x-6 border-y border-line bg-page px-4 py-2 text-xs font-semibold text-muted uppercase md:grid">
            <span>Retovix field</span><span>Imported file headers</span><span>First value in the file</span>
          </div>
          <ul className="divide-y divide-line md:divide-y-0 md:pt-2">
            {fields.map(({ key, label, required = false }) => {
              const column = mapping[key] ?? null;
              const twice = column !== null && Object.entries(mapping).some(([other, at]) => other !== key && at === column);
              return (
                <li key={key} className="grid items-start gap-x-6 gap-y-1 py-3 md:grid-cols-[14rem_minmax(0,28rem)_1fr] md:px-4 md:py-1.5">
                  <span aria-hidden className="flex items-center font-medium md:min-h-control">{label}{required && <span className="text-danger">&nbsp;*</span>}</span>
                  <Dropdown
                    label={label} hideLabel required={required} searchable clearable options={options} value={column} onChange={(at) => onMapping({ ...mapping, [key]: at })}
                    error={showMissing && required && column === null ? `Choose the column with the ${label.toLowerCase()}` : undefined}
                    warning={twice ? 'This column is also chosen for another field' : undefined}
                  />
                  <span className="flex min-w-0 items-center text-muted md:min-h-control"><span className="truncate">{column === null ? '' : examples[column]}</span></span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <Checkbox label="Save these choices for the next import from this browser" value={remember} onChange={onRemember} />
    </div>
  );
}
