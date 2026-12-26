import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '@/services/api-error';
import { saveFile } from '@/utils/dom';
import { dataExportService, type ExportOverview } from '../services/data-export.service';

/** Always fresh: the numbers are the ones of the file. */
export function useExportOverview() {
  return useQuery({ queryKey: ['data-export'], queryFn: ({ signal }) => dataExportService.overview(signal), staleTime: 0 });
}

type Download = { status: 'idle' | 'done' } | { status: 'running'; percent: number } | { status: 'failed'; message: string };

/** Leaving the page stops it. */
export function useDataDownload() {
  const [state, setState] = useState<Download>({ status: 'idle' });
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);

  const start = async (overview: ExportOverview) => {
    const stop = new AbortController();
    running.current = stop;
    const total = overview.lists.reduce((sum, { records }) => sum + records, 0);
    setState({ status: 'running', percent: 0 });
    try {
      const { makeFile } = await import('../utils/make-file');
      const file = await makeFile(overview, stop.signal, (records) => {
        // New bills can come in while it runs.
        if (!stop.signal.aborted) setState({ status: 'running', percent: Math.min(100, Math.floor((records / Math.max(1, total)) * 100)) });
      });
      saveFile(`${overview.businessName.replace(/[\\/:*?"<>|\s]+/g, ' ').trim()} ${overview.today}.xlsx`, file);
      setState({ status: 'done' });
    } catch (error) {
      if (!stop.signal.aborted) setState({ status: 'failed', message: getErrorMessage(error) });
    }
  };
  const cancel = () => {
    running.current?.abort();
    setState({ status: 'idle' });
  };
  return { state, start, cancel };
}
