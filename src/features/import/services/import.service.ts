import { api, type ApiAnswer } from '@/services/api';
import type { ImportCheck, ImportJob, ImportPage, ImportRequest } from '../types/import.types';

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;
/** A large file takes longer to send than other requests. */
const UPLOAD_TIMEOUT = 5 * 60_000;

/** Imports of every module of the open business. The endpoints are planned in docs/15-import.md. */
export const importService = {
  /** Which records exist already, and which names, such as categories, do not. */
  check: (module: string, keys: string[], names: Record<string, string[]> = {}) =>
    data(api.post<ApiAnswer<ImportCheck>>('/tenant/imports/check', { module, keys, names })),
  /** Answers as soon as the server has the rows. The same `requestId` never starts a second import. */
  start: ({ records, ...details }: ImportRequest, requestId: string) => {
    const form = new FormData();
    form.set('details', JSON.stringify(details));
    form.set('records', new Blob([JSON.stringify(records)], { type: 'application/json' }), 'records.json');
    return data(api.post<ApiAnswer<ImportJob>>('/tenant/imports', form, { headers: { 'Idempotency-Key': requestId }, timeoutMs: UPLOAD_TIMEOUT }));
  },
  list: (module: string, page: number, signal?: AbortSignal) => data(api.get<ApiAnswer<ImportPage>>('/tenant/imports', { query: { module, page }, signal })),
  get: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<ImportJob>>(`/tenant/imports/${encodeURIComponent(id)}`, { signal })),
  undo: (id: string) => data(api.post<ApiAnswer<ImportJob>>(`/tenant/imports/${encodeURIComponent(id)}/undo`)),
};
