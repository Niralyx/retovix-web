/* eslint-disable no-await-in-loop -- Each part starts where the one before ended. */
import { ApiError } from '@/services/api-error';
import { dataExportService, type ExportOverview } from '../services/data-export.service';
import { XlsxWriter } from './xlsx';

/** The server allows a number of requests per minute. A big shop waits for the next minute instead of failing. */
const WAIT_MS = 20_000;
const MOST_WAITS = 6;

const pause = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const timer = setTimeout(resolve, ms);
  signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason as Error); }, { once: true });
});

async function readPart(list: string, after: string | null, signal: AbortSignal) {
  for (let waits = 0; ; waits += 1) {
    try {
      return await dataExportService.part(list, after, signal);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 429 || waits === MOST_WAITS) throw error;
      await pause(WAIT_MS, signal);
    }
  }
}

/** Reads every list to its end and puts each on its own sheet. `onProgress` gets the records read so far. */
export async function makeFile({ lists }: ExportOverview, signal: AbortSignal, onProgress: (records: number) => void) {
  const file = new XlsxWriter();
  let done = 0;
  for (const { id, name, columns } of lists) {
    file.startSheet(name, columns);
    let after: string | null = null;
    do {
      const { rows, records, next } = await readPart(id, after, signal);
      signal.throwIfAborted();
      file.addRows(rows);
      onProgress(done += records);
      after = next;
    } while (after);
  }
  return file.finish();
}
