import { api, type ApiAnswer } from '@/services/api';
import type { ImportCheck, ImportJob, ImportPage, ImportRequest } from '../types/import.types';

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;
/** A large file takes longer to send than other requests. */
const UPLOAD_TIMEOUT = 5 * 60_000;

/** The server takes large data only as a file. */
const jsonFile = (value: unknown) => new Blob([JSON.stringify(value)], { type: 'application/json' });

/** Imports of every module of the open business. */
export const importService = {
  /** Which records exist already, and which names, such as categories, do not. */
  check: (module: string, keys: string[], names: Record<string, string[]> = {}) => {
    const form = new FormData();
    form.set('module', module);
    form.set('data', jsonFile({ keys, names }), 'data.json');
    return data(api.post<ApiAnswer<ImportCheck>>('/tenant/imports/check', form, { timeoutMs: UPLOAD_TIMEOUT }));
  },
  /** Answers as soon as the server has the rows. The same `requestId` never starts a second import. */
  start: ({ records, ...details }: ImportRequest, requestId: string) => {
    const form = new FormData();
    form.set('details', JSON.stringify(details));
    form.set('records', jsonFile(records), 'records.json');
    return data(api.post<ApiAnswer<ImportJob>>('/tenant/imports', form, { headers: { 'Idempotency-Key': requestId }, timeoutMs: UPLOAD_TIMEOUT }));
  },
  list: (module: string, page: number, signal?: AbortSignal) => data(api.get<ApiAnswer<ImportPage>>('/tenant/imports', { query: { module, page }, signal })),
  get: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<ImportJob>>(`/tenant/imports/${encodeURIComponent(id)}`, { signal })),
  undo: (id: string) => data(api.post<ApiAnswer<ImportJob>>(`/tenant/imports/${encodeURIComponent(id)}/undo`)),
};
