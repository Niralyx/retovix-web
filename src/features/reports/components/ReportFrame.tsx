import type { UseQueryResult } from '@tanstack/react-query';
import { BarChart3, Download } from 'lucide-react';
import type { ReactNode } from 'react';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { DatePicker, DateRangePicker, Dropdown } from '@/components/ui/fields';
import { appConfig } from '@/config/app.config';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { downloadCsv } from '@/utils/dom';
import { toCsv } from '@/utils/parse-csv';
import type { ReportFilter } from '../hooks/useReportFilter';
import type { ReportQuery } from '../services/reports.service';
import { presetsOf } from '../utils/presets';

interface ReportFrameProps<T> {
  title: string;
  /** Of the downloaded file; the days are added. */
  fileName: string;
  filter: ReportFilter;
  report: UseQueryResult<T>;
  isEmpty: (data: T) => boolean;
  rows: (data: T) => (string | number)[][];
  /** The report is about one day, not some. */
  oneDay?: boolean;
  emptyTitle?: string;
  /** More to choose from, before the store. */
  extra?: ReactNode;
  children: (data: T, query: ReportQuery) => ReactNode;
}

/** What every report has: days, store, download, and its states. */
export function ReportFrame<T>({ title, fileName, filter: { options, query, day, change }, report, isEmpty, rows, oneDay = false, emptyTitle = 'No sales on these days', extra, children }: ReportFrameProps<T>) {
  const { data, isPlaceholderData: stale } = report;
  const failed = options.isError ? options : report;
  const { stores = [], today } = options.data ?? {};
  const store = stores.find(({ id }) => id === query?.branchId);
  const download = () => {
    if (!data || !query) return;
    const name = [fileName, store?.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-'), ...(oneDay ? [day] : [query.from, query.to])].filter(Boolean).join('-');
    downloadCsv(`${name}.csv`, toCsv(rows(data)));
  };
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${title} · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="me-auto text-lg font-semibold">{title}</h1>
        {query && today && (
          <div className="flex flex-wrap gap-3 max-lg:order-last max-lg:w-full">
            {extra}
            {stores.length > 1 && (
              <Dropdown label="Store" hideLabel className="w-full sm:w-48" value={query.branchId ?? ''} options={[{ value: '', label: 'All stores' }, ...stores.map(({ id, name }) => ({ value: id, label: name }))]} onChange={(id) => change({ store: id ?? '' })} />
            )}
            {oneDay ? <DatePicker label="On" hideLabel className="w-full sm:w-48" max={today} value={day} onChange={(date) => { if (date) change({ date }); }} /> : (
              <DateRangePicker
                label="Days" hideLabel className="w-full sm:w-72" max={today} presets={presetsOf(today)} value={{ start: query.from, end: query.to }}
                onChange={({ start, end }) => { if (start && end) change({ from: start, to: end }); }}
              />
            )}
          </div>
        )}
        <Button variant="outline" leftIcon={Download} disabled={!data || stale || isEmpty(data)} onClick={download}>Download</Button>
      </header>
      <AsyncView
        data={data} isLoading={options.isLoading || report.isLoading} error={failed.error && getErrorMessage(failed.error)} onRetry={() => void failed.refetch()} isEmpty={isEmpty}
        empty={<div className="p-4 md:p-6"><EmptyState icon={BarChart3} title={emptyTitle} description={oneDay ? 'Choose another day or store.' : 'Choose other days or another store.'} /></div>}
      >
        {(ready) => <div aria-busy={stale} className={cn('flex flex-col gap-8 pt-6 pb-32', stale && 'opacity-60')}>{query && children(ready, query)}</div>}
      </AsyncView>
    </div>
  );
}
