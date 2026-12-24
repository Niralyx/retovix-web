import { Download, FileText, History, Lightbulb, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { IconButton } from '@/components/ui/button';
import { Dropdown, RadioGroup } from '@/components/ui/fields';
import { cn } from '@/lib/cn';
import { downloadCsv } from '@/utils/dom';
import { formatFileSize } from '@/utils/format-file-size';
import { toCsv } from '@/utils/parse-csv';
import { fieldsOf } from '../utils/check-rows';
import type { DuplicateHandling, ImportConfig } from '../types/import.types';
import { ACCEPT, ENCODINGS, isExcel } from '../utils/read-file';

interface ConfigureStepProps {
  config: ImportConfig;
  file: File | null;
  onFile: (file: File | null) => void;
  error: string | undefined;
  duplicates: DuplicateHandling;
  onDuplicates: (value: DuplicateHandling) => void;
  encoding: string;
  onEncoding: (value: string) => void;
}

const link = 'flex min-h-8 items-center gap-1.5 rounded-md text-sm text-primary hover:underline focus-visible:outline-2 focus-visible:outline-focus';
const row = { layout: 'horizontal' } as const;

export function ConfigureStep({ config, file, onFile, error, duplicates, onDuplicates, encoding, onEncoding }: ConfigureStepProps) {
  const [over, setOver] = useState(false);
  const { module: { name, noun, paths }, matchKey, samples = [], tips = [] } = config;
  const plural = name.toLowerCase();
  const fields = fieldsOf(config);
  const matchedBy = fields.find(({ key }) => key === matchKey)?.label ?? 'name';
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Import" className="-mb-2 flex flex-wrap justify-end gap-x-5">
        <Link to={paths.history} className={link}><History aria-hidden className="size-4" />Import History</Link>
      </nav>
      <div className="flex flex-col gap-3">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            const [dropped] = event.dataTransfer.files;
            if (dropped) onFile(dropped);
          }}
          className={cn('flex min-h-56 flex-col items-center justify-center gap-3 rounded-md border border-dashed px-4 py-8 text-center text-sm', error ? 'border-danger' : 'border-control-line', over ? 'bg-primary-subtle' : 'bg-page')}
        >
          <span className="grid size-12 place-items-center rounded-full border border-line bg-surface text-muted">
            {file ? <FileText aria-hidden className="size-5" /> : <Download aria-hidden className="size-5" />}
          </span>
          {file ? (
            <p className="flex max-w-full items-center gap-2">
              <span className="min-w-0 truncate font-medium">{file.name}</span>
              <span className="shrink-0 text-muted">{formatFileSize(file.size)}</span>
              <IconButton icon={X} size="sm" label={`Remove ${file.name}`} onClick={() => onFile(null)} />
            </p>
          ) : <p className="font-medium">Drag and drop file to import</p>}
          <label className="relative inline-flex h-control cursor-pointer items-center rounded-md bg-primary px-4 font-medium text-on-primary hover:bg-primary-hover has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
            {file ? 'Replace File' : 'Choose File'}
            <input
              type="file" accept={ACCEPT} aria-describedby="import-file-hint import-file-error" title="" className="absolute inset-0 cursor-pointer opacity-0"
              onChange={(event) => {
                const chosen = event.target.files?.[0];
                if (chosen) onFile(chosen);
                event.target.value = '';
              }}
            />
          </label>
          <p id="import-file-hint" className="text-xs text-muted">Maximum File Size: 25 MB &bull; File Format: CSV or TSV or XLSX</p>
        </div>
        <p id="import-file-error" role="alert" className="text-sm text-danger empty:hidden">{error}</p>
        <p className="text-sm text-muted">
          Download a{' '}
          <button
            type="button" className="rounded-md text-primary hover:underline focus-visible:outline-2 focus-visible:outline-focus"
            onClick={() => downloadCsv(`sample-${plural.replaceAll(' ', '-')}.csv`, toCsv([fields.map(({ label }) => label), fields.map(({ sample = '' }) => sample), ...samples.map((row) => fields.map(({ key }) => row[key] ?? ''))]))}
          >
            sample file
          </button>{' '}
          and compare it with yours, so that every column has the right heading.
        </p>
      </div>
      <div className="grid items-start gap-x-14 gap-y-6 xl:grid-cols-2">
        <div className="flex flex-col gap-5">
          <RadioGroup<DuplicateHandling>
            {...row} label="Duplicate Handling" required value={duplicates} onChange={(value) => onDuplicates(value ?? 'skip')}
            info={`What to do when ${/^[aeiou]/.test(noun) ? 'an' : 'a'} ${noun} with the same ${matchedBy} is already in Retovix.`}
            options={[
              { value: 'skip', label: 'Skip Duplicates', description: `Keeps the ${plural} in Retovix as they are and leaves out their rows.` },
              { value: 'overwrite', label: `Overwrite ${plural}`, description: `Replaces the ${plural} in Retovix with what is in the file.` },
            ]}
          />
          <Dropdown
            {...row} label="Character Encoding" info="How the letters are stored in the file. Change it only when letters look wrong." searchable options={ENCODINGS}
            value={encoding} onChange={(value) => onEncoding(value ?? 'utf-8')}
            {...(file && isExcel(file) && { disabled: true, helperText: 'Not needed for Excel files.' })}
          />
        </div>
        <section className="rounded-md bg-page p-5 text-sm">
          <h2 className="flex items-center gap-2 font-medium"><Lightbulb aria-hidden className="size-4 text-warning" />Page Tips</h2>
          <ul className="mt-3 flex list-disc flex-col gap-2 ps-5 marker:text-muted">
            {[...tips, 'The first row of the file must hold the headings.', 'From an Excel file, only the first sheet is read. Save other formats as CSV or XLSX first.', 'In the next step you can save which columns you chose, for files with the same headings.'].map((tip) => <li key={tip}>{tip}</li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}
