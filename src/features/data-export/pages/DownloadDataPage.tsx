import { Download } from 'lucide-react';
import { PageBar } from '@/components/layout/page';
import { AsyncView } from '@/components/shared/states';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { getErrorMessage } from '@/services/api-error';
import { useDataDownload, useExportOverview } from '../hooks/useDataDownload';
import type { ExportOverview } from '../services/data-export.service';

/** One Excel file with everything the shop has entered. */
export function DownloadDataPage() {
  const overview = useExportOverview();
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Download Data · ${appConfig.name}`}</title>
      <PageBar title="Download Data" />
      <AsyncView data={overview.data} isLoading={overview.isLoading} error={overview.error && getErrorMessage(overview.error)} onRetry={() => void overview.refetch()}>
        {(data) => <Copy overview={data} />}
      </AsyncView>
    </div>
  );
}

function Copy({ overview }: { overview: ExportOverview }) {
  const { state, start, cancel } = useDataDownload();
  const running = state.status === 'running';
  return (
    <div className="flex max-w-3xl flex-col gap-6 px-4 py-6 text-sm md:px-6">
      <p className="text-muted">Get a copy of everything in your shop as one Excel file, with a sheet for each list below. It has all stores and all years. Pictures are not in it.</p>
      <Alert variant="info">The file has your prices, costs and the details of your customers. Keep it in a safe place.</Alert>
      {state.status === 'failed' && <Alert variant="error">{`The file was not made. ${state.message}`}</Alert>}
      {state.status === 'done' && <Alert variant="success">Your file is ready. Look in the downloads of your browser.</Alert>}
      {running ? (
        <div className="flex flex-col items-start gap-3">
          <div className="w-full">
            <p id="progress" className="flex justify-between gap-4 font-medium"><span>Making your file. Please keep this page open.</span><span className="tabular-nums">{state.percent}%</span></p>
            <div role="progressbar" aria-labelledby="progress" aria-valuenow={state.percent} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2 overflow-hidden rounded-md bg-subtle"><div className="h-full bg-primary" style={{ width: `${state.percent}%` }} /></div>
          </div>
          <Button variant="outline" onClick={cancel}>Cancel</Button>
        </div>
      ) : <Button className="self-start" leftIcon={Download} onClick={() => void start(overview)}>Download My Data</Button>}
      <section aria-labelledby="sheets">
        <h2 id="sheets" className="text-base font-semibold">In the file</h2>
        <ul className="mt-3 grid gap-x-10 sm:grid-cols-2">
          {overview.lists.map(({ id, name, records }) => <li key={id} className="flex justify-between gap-4 border-b border-line py-2.5"><span>{name}</span>{!/-items$/.test(id) && <span className="text-muted tabular-nums">{records.toLocaleString(appConfig.locale)}</span>}</li>)}
        </ul>
      </section>
    </div>
  );
}
