import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import { FormFooter } from '@/components/form';
import { useConfirm } from '@/components/shared/confirm';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { getErrorMessage } from '@/services/api-error';
import { importService } from '../services/import.service';
import type { DecimalMark, DuplicateHandling, ImportCheck, ImportConfig, ImportMapping, ImportTable } from '../types/import.types';
import { checkRows, fieldsOf, guessMapping, keyOf, lookupNames, type CheckedRow } from '../utils/check-rows';
import { fileProblem, ImportFileError, readImportFile } from '../utils/read-file';
import { ConfigureStep } from './ConfigureStep';
import { ImportHeader } from './ImportHeader';
import { ImportSteps } from './ImportSteps';
import { MapStep } from './MapStep';
import { PreviewStep } from './PreviewStep';

export interface ImportWizardProps {
  config: ImportConfig;
  onClose: () => void;
}

/** What was chosen last time: the heading for each field, and the decimal mark. */
interface Saved {
  headings: Record<string, string>;
  decimal: DecimalMark;
}
function readSaved(text: string): Saved | null {
  try {
    return text ? (JSON.parse(text) as Saved) : null;
  } catch {
    return null;
  }
}

/** What the last step shows. The id stops the same rows from being imported twice. */
interface Preview {
  id: string;
  fresh: CheckedRow[];
  existing: CheckedRow[];
  wrong: CheckedRow[];
  newNames: ImportCheck['newNames'];
}

/** Imports records of any module from a file: choose it, match its columns, check the rows. The module gives only its fields. */
export function ImportWizard({ config, onClose }: ImportWizardProps) {
  const { module } = config;
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string>();
  const [duplicates, setDuplicates] = useState<DuplicateHandling>('skip');
  const [encoding, setEncoding] = useState('utf-8');
  /** Null when the file or its encoding changed. */
  const [table, setTable] = useState<ImportTable | null>(null);
  const [mapping, setMapping] = useState<ImportMapping>({});
  const [showMissing, setShowMissing] = useState(false);
  const [savedText, setSavedText] = useLocalStorage(`import:${module.id}`, '');
  const [remember, setRemember] = useState(Boolean(savedText));
  const [decimal, setDecimal] = useState<DecimalMark>('.');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [without, setWithout] = useState<string[]>([]);
  const count = preview ? preview.fresh.length + (duplicates === 'overwrite' ? preview.existing.length : 0) : 0;

  // A new step starts at its title, also for screen readers.
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    heading.current?.focus({ preventScroll: true });
    heading.current?.closest('main')?.scrollTo?.({ top: 0 });
  }, [step]);

  const chooseFile = (next: File | null) => {
    const problem = next ? fileProblem(next) : undefined;
    setError(problem);
    setFile(problem ? null : next);
    setTable(null);
  };

  const readFile = async () => {
    if (!file) return;
    if (table) return setStep(1);
    setBusy(true);
    try {
      const read = await readImportFile(file, encoding);
      const saved = readSaved(savedText);
      const guessed = guessMapping(config, read.headings);
      for (const [key, name] of Object.entries(saved?.headings ?? {})) {
        const at = read.headings.indexOf(name);
        if (key in guessed && at >= 0) guessed[key] = at;
      }
      setTable(read);
      setMapping(guessed);
      setDecimal(saved?.decimal === ',' ? ',' : '.');
      setShowMissing(false);
      setStep(1);
    } catch (e) {
      setError(e instanceof ImportFileError ? e.message : getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const finishMapping = async () => {
    if (!table) return;
    if (fieldsOf(config).some(({ key, required }) => required && (mapping[key] ?? null) === null)) {
      setShowMissing(true);
      return void toast.error('Choose a column for every field with a star.');
    }
    const headings = Object.fromEntries(Object.entries(mapping).flatMap(([key, at]) => (at === null ? [] : [[key, table.headings[at] ?? '']])));
    setSavedText(remember ? JSON.stringify({ headings, decimal } satisfies Saved) : '');
    setBusy(true);
    try {
      const rows = checkRows(config, table, mapping, decimal);
      const good = rows.filter(({ problems }) => !problems.length);
      const keys = good.map(({ record }) => keyOf(config, record)).filter(Boolean);
      const found = good.length ? await importService.check(module.id, keys, lookupNames(config, good)) : { existing: [], newNames: {} };
      const known = new Set(found.existing.map((key) => key.toLowerCase()));
      const exists = ({ record }: CheckedRow) => known.has(keyOf(config, record));
      setPreview({ id: crypto.randomUUID(), fresh: good.filter((row) => !exists(row)), existing: good.filter(exists), wrong: rows.filter(({ problems }) => problems.length), newNames: found.newNames });
      setWithout([]);
      setStep(2);
    } catch (e) {
      toast.error(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (!preview || !file) return;
    setBusy(true);
    try {
      // The ones that exist are sent too: the server decides again, and the history shows them.
      const rows = [...preview.fresh, ...preview.existing].sort((x, y) => x.row - y.row);
      const job = await importService.start({
        module: module.id, fileName: file.name, duplicates, matchKey: config.matchKey, decimal, leftOut: preview.wrong.length,
        fields: fieldsOf(config).filter(({ key }) => (mapping[key] ?? null) !== null).map(({ key, label, choices }) => ({ key, label, ...(choices && { choices: Object.fromEntries(choices.map((choice) => [choice.value, choice.label])) }) })),
        createNames: Object.keys(preview.newNames).filter((key) => !without.includes(key)),
        records: rows.map(({ row, record }) => ({ row, values: record })),
      }, preview.id);
      void navigate(generatePath(module.paths.result, { importId: job.id }), { replace: true });
    } catch (e) {
      toast.error(getErrorMessage(e));
      setBusy(false);
    }
  };

  const close = () => {
    if (!file) return onClose();
    void confirm({ title: 'Stop the import?', message: 'Nothing from this file has been imported.', confirmLabel: 'Stop', variant: 'danger', onConfirm: onClose });
  };

  return (
    <div className="flex min-h-full flex-col bg-surface">
      <ImportHeader title={[`${module.name} - Select File`, 'Map Fields', 'Preview'][step] ?? ''} titleRef={heading} onClose={close}>
        <div className="mt-2"><ImportSteps current={step} /></div>
      </ImportHeader>
      <div className="w-full px-4 pt-6 pb-32 md:px-6">
        {step === 0 && (
          <ConfigureStep
            config={config} file={file} onFile={chooseFile} error={error} duplicates={duplicates} onDuplicates={setDuplicates} encoding={encoding}
            onEncoding={(next) => {
              setEncoding(next);
              setError(undefined);
              setTable(null);
            }}
          />
        )}
        {step === 1 && table && (
          <MapStep
            config={config} fileName={file?.name ?? ''} table={table} mapping={mapping} onMapping={setMapping} decimal={decimal} onDecimal={setDecimal}
            remember={remember} onRemember={setRemember} showMissing={showMissing}
          />
        )}
        {step === 2 && table && preview && (
          <PreviewStep
            config={config} table={table} mapping={mapping} duplicates={duplicates} fresh={preview.fresh} existing={preview.existing} wrong={preview.wrong}
            newNames={preview.newNames} without={without} onWithout={setWithout}
          />
        )}
      </div>
      <FormFooter>
        {step > 0 && <Button variant="outline" leftIcon={ChevronLeft} disabled={busy} onClick={() => setStep(step - 1)}>Previous</Button>}
        {step === 0 && <Button rightIcon={ChevronRight} disabled={!file} isLoading={busy} onClick={() => void readFile()}>Next</Button>}
        {step === 1 && <Button rightIcon={ChevronRight} isLoading={busy} onClick={() => void finishMapping()}>Next</Button>}
        {step === 2 && <Button disabled={!count} isLoading={busy} onClick={() => void send()}>Import</Button>}
        <Button variant="outline" className="ms-auto" disabled={busy} onClick={close}>Cancel</Button>
      </FormFooter>
    </div>
  );
}
