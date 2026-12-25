import { FileSpreadsheet } from 'lucide-react';
import { generatePath, Link, useNavigate } from 'react-router-dom';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { getErrorMessage } from '@/services/api-error';
import { ImportHeader } from '../components/ImportHeader';
import { useImportHistory } from '../hooks/useImports';
import type { ImportModule, ImportSummary } from '../types/import.types';
import { formatMoment } from '../utils/format';

const status = ({ status: state, undone, failed }: ImportSummary) => {
  if (undone) return <Badge>Undone</Badge>;
  if (state === 'failed') return <Badge variant="danger">Stopped</Badge>;
  if (state !== 'done') return <Badge variant="info">Importing</Badge>;
  return failed ? <Badge variant="warning">Done with errors</Badge> : <Badge variant="success">Done</Badge>;
};
const cell = 'px-3 py-3 text-start align-top md:px-6';
const number = 'hidden px-3 py-3 text-end align-top tabular-nums md:table-cell md:px-6';

/** Every import of a module: who, when, and what came of it. */
export function ImportHistoryPage({ module }: { module: ImportModule }) {
  const navigate = useNavigate();
  const history = useImportHistory(module.id);
  const { name, paths } = module;
  const start = <Button onClick={() => void navigate(paths.start)}>Import {name}</Button>;
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Import History · ${appConfig.name}`}</title>
      <ImportHeader title={`${name} - Import History`} onClose={() => void navigate(paths.start)} />
      <AsyncView
        data={history.data?.pages.flatMap(({ items }) => items)} isLoading={history.isLoading} error={history.error && getErrorMessage(history.error)} onRetry={() => void history.refetch()}
        isEmpty={(imports) => !imports.length}
        empty={<div className="p-4 md:p-6"><EmptyState icon={FileSpreadsheet} title="No imports yet" description={`Every import of ${name.toLowerCase()} is listed here with its result.`} action={start} /></div>}
      >
        {(imports) => (
          <>
            <div className="flex justify-end px-4 py-3 md:px-6">{start}</div>
            <table className="w-full text-sm">
              <thead className="border-y border-line bg-page text-xs text-muted uppercase">
                <tr>
                  <th scope="col" className={cell}>File</th><th scope="col" className={`${cell} hidden lg:table-cell`}>Imported by</th><th scope="col" className={cell}>Result</th>
                  {['Added', 'Updated', 'Skipped', 'Failed'].map((title) => <th key={title} scope="col" className={number}>{title}</th>)}
                </tr>
              </thead>
              <tbody>
                {imports.map((job) => (
                  <tr key={job.id} className="border-b border-line hover:bg-page">
                    <td className={`${cell} break-all`}>
                      <Link to={generatePath(paths.result, { importId: job.id })} className="rounded-md text-primary hover:underline focus-visible:outline-2 focus-visible:outline-focus">{job.fileName}</Link>
                      <p className="mt-0.5 text-xs break-normal text-muted">{formatMoment(job.createdAt)}</p>
                    </td>
                    <td className={`${cell} hidden lg:table-cell`}>{job.createdBy}</td>
                    <td className={cell}>
                      {status(job)}
                      <p className="mt-1 text-xs text-muted md:hidden">{job.added} added, {job.updated} updated, {job.skipped} skipped, {job.failed} failed</p>
                    </td>
                    {[job.added, job.updated, job.skipped, job.failed].map((value, i) => <td key={i} className={number}>{value}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            {history.hasNextPage && <div className="p-4 text-center"><Button variant="outline" isLoading={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>Show more</Button></div>}
          </>
        )}
      </AsyncView>
    </div>
  );
}
