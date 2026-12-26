import { api, type ApiAnswer } from '@/services/api';

export type Cell = string | number | null;
export interface ExportOverview {
  businessName: string;
  /** In the timezone of the shop. */
  today: string;
  lists: { id: string; name: string; columns: string[]; records: number }[];
}
export interface ExportPart {
  rows: Cell[][];
  records: number;
  /** Null: this was the last part. */
  next: string | null;
}

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;

export const dataExportService = {
  overview: (signal?: AbortSignal) => data(api.get<ApiAnswer<ExportOverview>>('/tenant/export', { signal })),
  part: (list: string, after: string | null, signal?: AbortSignal) => data(api.get<ApiAnswer<ExportPart>>(`/tenant/export/${encodeURIComponent(list)}`, { query: { after }, signal })),
};
