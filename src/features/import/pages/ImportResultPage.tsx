import { useQueryClient } from '@tanstack/react-query';
import { Download, Undo2 } from 'lucide-react';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FormFooter } from '@/components/form';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView } from '@/components/shared/states';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/loader';
import { appConfig } from '@/config/app.config';
import { getErrorMessage } from '@/services/api-error';
import { downloadCsv } from '@/utils/dom';
import { ImportHeader } from '../components/ImportHeader';
import { RowsTable } from '../components/RowsTable';
import { isWorking, useImport, useUndoImport } from '../hooks/useImports';
import type { ImportJob, ImportModule } from '../types/import.types';
import { formatCount, formatMoment } from '../utils/format';
import { problemsCsv } from '../utils/problems-csv';

/** The progress of an import, then what came of it. Can be opened again from the history. */
export function ImportResultPage({ module }: { module: ImportModule }) {
  const { importId = '' } = useParams();
  const navigate = useNavigate();
  const job = useImport(importId);
  const title = !job.data ? 'Import' : isWorking(job.data) ? `Importing ${module.name}` : 'Import Result';
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${title} · ${appConfig.name}`}</title>
      <ImportHeader title={title} onClose={() => void navigate(module.paths.history)} />
      <AsyncView data={job.data} isLoading={job.isLoading} error={job.error && getErrorMessage(job.error)} onRetry={() => void job.refetch()}>
        {(data) => (isWorking(data) ? <Working job={data} module={module} /> : <Result job={data} module={module} />)}
      </AsyncView>
    </div>
  );
}

function Working({ job: { fileName, processed, total }, module }: { job: ImportJob; module: ImportModule }) {
  const navigate = useNavigate();
  return (
    <>
      <div className="flex w-full flex-col gap-4 px-4 pt-10 pb-32 text-sm md:px-6">
        <p className="break-words">File: <span className="font-medium">{fileName}</span></p>
        <Progress label={`Importing ${module.name.toLowerCase()}`} value={total ? (processed / total) * 100 : undefined} />
        <p className="tabular-nums">{formatCount(processed)} of {formatCount(total)} rows</p>
        <Alert>You can leave this page. The import goes on, and its result is in the Import History.</Alert>
      </div>
      <FormFooter><Button variant="outline" onClick={() => void navigate(module.paths.history)}>Import History</Button></FormFooter>
    </>
  );
}

function Result({ job, module }: { job: ImportJob; module: ImportModule }) {
  const { fileName, status, total, processed, added, updated, skipped, failed, leftOut, undone, canUndo, problems, createdAt, createdBy, fields } = job;
  const { id, name, noun, plural = name.toLowerCase(), refresh, paths } = module;
  const navigate = useNavigate();
  const confirm = useConfirm();
  const client = useQueryClient();
  const undo = useUndoImport(job.id);
  const [title] = fields;
  const records = (count: number) => `${formatCount(count)} ${count === 1 ? noun : plural}`;

  // The list of the module and the setup steps may have changed.
  useEffect(() => {
    for (const first of [...(refresh ?? [id]), 'onboarding', 'organizations']) void client.invalidateQueries({ queryKey: [first] });
  }, [client, id, refresh, undone]);

  const askUndo = () => void confirm({
    title: 'Undo this import?',
    message: `The ${records(added)} that it added will be removed, except the ones already used, for example in a sale.${updated ? ` The ${records(updated)} that it changed will stay changed.` : ''}`,
    confirmLabel: 'Undo import', variant: 'danger',
    onConfirm: async () => {
      try {
        await undo.mutateAsync();
      } catch (error) {
        throw new Error(getErrorMessage(error), { cause: error });
      }
    },
  });

  return (
    <>
      <div className="flex w-full flex-col gap-6 px-4 pt-6 pb-32 text-sm md:px-6">
        {undone ? <Alert title="This import was undone">{formatMoment(undone.at)}: {records(undone.removed)} removed.{undone.kept > 0 && ` ${records(undone.kept)} stayed, because they are already used.`}</Alert>
          : status === 'failed' ? <Alert variant="error" title="The import stopped">It stopped after {formatCount(processed)} of {formatCount(total)} rows. What was imported until then stays. Import the file again to continue: with Skip Duplicates, nothing is added twice.</Alert>
            : failed || !(added + updated) ? <Alert variant="warning" title={added + updated ? 'Some rows could not be imported' : 'Nothing was imported'}>See the reasons below.</Alert>
              : <Alert variant="success" title="The import is complete">{records(added + updated)} imported.</Alert>}
        <p className="break-words text-muted">{fileName}, {formatMoment(createdAt)}, {createdBy}</p>
        <dl className="grid grid-cols-2 divide-line rounded-md bg-page max-lg:gap-y-2 lg:grid-cols-4 lg:divide-x">
          {[['Added', added], ['Updated', updated], ['Skipped', skipped], ['Failed', failed]].map(([label, count]) => (
            <div key={label} className="flex flex-col-reverse p-4">
              <dt className="text-muted">{label}</dt><dd className="text-3xl font-semibold tabular-nums">{formatCount(Number(count))}</dd>
            </div>
          ))}
        </dl>
        {leftOut > 0 && <p className="text-muted">{leftOut === 1 ? '1 more row was' : `${formatCount(leftOut)} more rows were`} left out in the preview, because of problems in the file.</p>}
        {problems.length > 0 && (
          <section>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Rows that were not imported</h2>
              <Button variant="outline" size="sm" leftIcon={Download} onClick={() => downloadCsv(`not-imported-${plural.replaceAll(' ', '-')}.csv`, problemsCsv(job))}>Download these rows</Button>
            </div>
            <p className="mb-3 text-muted">Correct them in the downloaded file and import it again.</p>
            <RowsTable
              headings={[title?.label ?? 'Name', 'Result', 'Reason']} rows={problems}
              cells={({ kind, message, values }) => [title ? String(values[title.key] ?? '') : '', kind === 'failed' ? 'Failed' : 'Skipped', message]}
            />
          </section>
        )}
      </div>
      <FormFooter>
        <Button onClick={() => void navigate(paths.list)}>View {name}</Button>
        <Button variant="outline" onClick={() => void navigate(paths.start)}>Import another file</Button>
        {canUndo && <Button variant="outline" leftIcon={Undo2} className="text-danger sm:ms-auto" onClick={askUndo}>Undo import</Button>}
      </FormFooter>
    </>
  );
}
