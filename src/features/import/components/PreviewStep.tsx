import { ChevronDown, ChevronUp, CircleCheck, Download, Info, TriangleAlert } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/fields';
import { downloadCsv } from '@/utils/dom';
import { toCsv } from '@/utils/parse-csv';
import type { DuplicateHandling, ImportCheck, ImportConfig, ImportMapping, ImportTable, ImportValue } from '../types/import.types';
import { fieldsOf, type CheckedRow } from '../utils/check-rows';
import { RowsTable } from './RowsTable';

const action = 'flex min-h-8 items-center gap-1 rounded-md text-primary hover:underline focus-visible:outline-2 focus-visible:outline-focus disabled:text-muted disabled:no-underline';

const show = (value: ImportValue | undefined, choices: { value: string; label: string }[] = []) =>
  (typeof value === 'boolean' ? (value ? 'Yes' : 'No') : (choices.find((choice) => choice.value === value)?.label ?? value ?? ''));

interface PreviewStepProps {
  config: ImportConfig;
  table: ImportTable;
  mapping: ImportMapping;
  duplicates: DuplicateHandling;
  /** Rows without problems: new ones, and ones that are already in Retovix. */
  fresh: CheckedRow[];
  existing: CheckedRow[];
  wrong: CheckedRow[];
  newNames: ImportCheck['newNames'];
  /** Fields whose new names are not to be created. */
  without: string[];
  onWithout: (fields: string[]) => void;
}

export function PreviewStep({ config, table, mapping, duplicates, fresh, existing, wrong, newNames, without, onWithout }: PreviewStepProps) {
  const { module: { name, plural = name.toLowerCase() } } = config;
  const records = `${plural.charAt(0).toUpperCase()}${plural.slice(1)}`;
  const all = fresh.length + existing.length + wrong.length;
  const ready = duplicates === 'overwrite' ? [...fresh, ...existing].sort((a, b) => a.row - b.row) : fresh;
  const used = new Set(Object.values(mapping));
  const unmapped = table.headings.filter((_, i) => !used.has(i));
  const fields = fieldsOf(config).filter(({ key }) => (mapping[key] ?? null) !== null);
  const [title] = fields;
  const matchLabel = fields.find(({ key }) => key === config.matchKey)?.label ?? '';
  const lookups = fields.filter(({ key }) => newNames[key]?.length);

  return (
    <div className="flex flex-col gap-4 text-sm">
      {ready.length === all ? <Alert variant="success">{all === 1 ? 'The row' : `All ${all} rows`} can be imported.</Alert>
        : ready.length ? <Alert variant="warning">{ready.length} of {all} rows can be imported. The other {all - ready.length} will be skipped.</Alert>
          : existing.length ? <Alert variant="warning">There is nothing new to import. To change the {plural} that are already in Retovix, go back to the first step and choose Overwrite.</Alert>
            : <Alert variant="error">None of the rows can be imported. Correct the file, or go back and choose other columns.</Alert>}
      {lookups.map(({ key, label, lookup }) => {
        const names = newNames[key] ?? [];
        const skip = without.includes(key);
        return (
          <section key={key} aria-label={`New ${lookup}`} className="rounded-md bg-page p-4">
            <Checkbox
              label={`Create ${names.length} new ${names.length === 1 ? label.toLowerCase() : lookup}`} value={!skip}
              helperText={skip ? `These rows will be imported without a ${label.toLowerCase()}.` : 'They are in the file, but not in Retovix yet.'}
              onChange={(create) => onWithout(create ? without.filter((field) => field !== key) : [...without, key])}
            />
            <Names names={names} />
          </section>
        );
      })}
      <div className="divide-y divide-line border-b border-line">
        <Group title={`${records} that are ready to be imported`} count={ready.length} look="good">
          <RowsTable headings={fields.map(({ label }) => label)} rows={ready} cells={({ record }) => fields.map(({ key, choices }) => show(record[key], choices))} />
        </Group>
        <Group title={`Already in Retovix, will be ${duplicates === 'overwrite' ? 'overwritten' : 'skipped'}`} count={existing.length} look="info">
          <RowsTable headings={[matchLabel, title?.label ?? '']} rows={existing} cells={({ record }) => [show(record[config.matchKey]), title ? show(record[title.key]) : '']} />
        </Group>
        <Group
          title="No. of Records skipped" count={wrong.length} startsOpen
          extra={(
            <button
              type="button" className={action}
              onClick={() => downloadCsv(`skipped-${plural.replaceAll(' ', '-')}.csv`, toCsv([[...table.headings, 'Problem'], ...wrong.map(({ cells, problems }) => [...table.headings.map((_, i) => cells[i] ?? ''), problems.join('; ')])]))}
            >
              Download skipped rows<Download aria-hidden className="size-4" />
            </button>
          )}
        >
          <RowsTable headings={[title?.label ?? '', 'Problem']} rows={wrong} cells={({ cells, problems }) => [title ? cells[mapping[title.key] ?? -1] : '', problems.map((problem) => <p key={problem}>{problem}</p>)]} />
        </Group>
        <Group title="Unmapped Fields" count={unmapped.length}>
          <p className="text-muted">These columns of your file are not chosen for any field and will be left out.</p>
          <div className="pb-4"><Names names={unmapped} /></div>
        </Group>
      </div>
    </div>
  );
}

function Names({ names }: { names: string[] }) {
  const shown = names.slice(0, 30);
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {shown.map((name, i) => <li key={`${name}-${i}`} className="max-w-full rounded-md border border-line bg-surface px-2 py-1 break-words">{name}</li>)}
      {names.length > shown.length && <li className="py-1 text-muted">and {names.length - shown.length} more</li>}
    </ul>
  );
}

const looks = { good: [CircleCheck, 'text-success'], info: [Info, 'text-info'], warning: [TriangleAlert, 'text-warning'] } as const;

function Group({ title, count, look = 'warning', startsOpen = false, extra, children }: { title: string; count: number; look?: keyof typeof looks; startsOpen?: boolean; extra?: ReactNode; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(startsOpen);
  const Arrow = open && count ? ChevronUp : ChevronDown;
  const [Icon, tone] = looks[look];
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-x-4 py-2">
        <h2 className="flex items-center gap-2">
          {count > 0 && <Icon aria-hidden className={`size-4 shrink-0 ${tone}`} />}
          <span>{title}<span className="ms-2 font-medium">- {count}</span></span>
        </h2>
        <div className="flex items-center gap-4">
          {count > 0 && extra}
          <button type="button" aria-expanded={open && count > 0} aria-controls={id} aria-label={`${open && count ? 'Hide' : 'View'} details: ${title}`} disabled={!count} onClick={() => setOpen(!open)} className={action}>
            {open && count ? 'Hide' : 'View'} Details<Arrow aria-hidden className="size-4" />
          </button>
        </div>
      </div>
      <div id={id}>{open && count > 0 && children}</div>
    </section>
  );
}
