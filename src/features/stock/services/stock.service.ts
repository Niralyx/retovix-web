import { api, type ApiAnswer } from '@/services/api';

export type AdjustmentReason = 'made' | 'received' | 'opening' | 'count' | 'found' | 'damaged' | 'expired' | 'lost' | 'own_use' | 'other';

/** Something that is counted: an item, or one variant of it. */
export interface StockRow {
  variantId: string;
  name: string;
  sku: string;
  unit: string;
  /** Digits after the point that its quantity may have. */
  decimals: number;
  onHand: number;
  /** Average cost of what is there, else the cost price of the item. */
  unitCost: number | null;
}
export interface StockOptions {
  branches: { id: string; name: string }[];
  /** In the timezone of the business. */
  today: string;
}

export interface AdjustmentRequest {
  branchId: string;
  date: string;
  reason: AdjustmentReason;
  reference: string;
  note: string;
  /** The quantity is the change: less than 0 takes out. */
  lines: { variantId: string; quantity: number; unitCost: number | null }[];
}
export interface AdjustmentRow {
  id: string;
  number: string;
  date: string;
  branch: string;
  reason: AdjustmentReason;
  reference: string;
  note: string;
  itemsCount: number;
  /** Change of the stock value. */
  value: number;
  createdBy: string;
  createdAt: string;
  reversed: boolean;
}
export interface Adjustment extends AdjustmentRow {
  lines: { variantId: string; name: string; sku: string; unit: string; before: number; change: number; after: number; value: number }[];
  reversal: { at: string; by: string } | null;
}
export interface AdjustmentPage {
  items: AdjustmentRow[];
  total: number;
  page: number;
  pageSize: number;
}

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;

/** Stock of the open business. */
export const stockService = {
  options: (signal?: AbortSignal) => data(api.get<ApiAnswer<StockOptions>>('/tenant/stock/options', { signal })),
  search: async (branchId: string, search: string, signal?: AbortSignal) => (await data(api.get<ApiAnswer<{ items: StockRow[] }>>('/tenant/stock', { query: { branchId, search }, signal }))).items,
  adjustments: (query: { search: string; page: number }, signal?: AbortSignal) => data(api.get<ApiAnswer<AdjustmentPage>>('/tenant/stock/adjustments', { query, signal })),
  adjustment: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<Adjustment>>(`/tenant/stock/adjustments/${encodeURIComponent(id)}`, { signal })),
  /** The same `requestId` never changes the stock twice. */
  adjust: (request: AdjustmentRequest, requestId: string) => data(api.post<ApiAnswer<Adjustment>>('/tenant/stock/adjustments', request, { headers: { 'Idempotency-Key': requestId } })),
  reverse: (id: string) => data(api.post<ApiAnswer<Adjustment>>(`/tenant/stock/adjustments/${encodeURIComponent(id)}/reverse`)),
};
