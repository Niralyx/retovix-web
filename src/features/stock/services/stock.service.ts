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
/** One change of the stock of an item. */
export interface StockMove {
  id: string;
  at: string;
  /** Set when it was entered for another business day. */
  forDate: string | null;
  store: string;
  /** Empty for an item without variants. */
  variant: string;
  /** Less than 0 went out. */
  change: number;
  /** In that store, after it. */
  after: number;
  source: 'adjustment' | 'import' | 'sale' | 'return';
  /** A cancelled bill, or an adjustment or import that was undone. */
  undone: boolean;
  refId: string;
  /** Of the bill, return or adjustment, or the file name of the import. */
  number: string;
  by: string;
  reason: string;
}
export interface StockHistory {
  name: string;
  unit: string;
  /** In the chosen stores and variants. */
  onHand: number;
  stores: { id: string; name: string }[];
  /** Empty for an item without variants. */
  variants: { id: string; name: string }[];
  today: string;
  items: StockMove[];
  total: number;
  page: number;
  pageSize: number;
}
export interface StockHistoryQuery {
  from?: string;
  to?: string;
  branchId?: string;
  variantId?: string;
  page: number;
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
  history: (itemId: string, query: StockHistoryQuery, signal?: AbortSignal) => data(api.get<ApiAnswer<StockHistory>>(`/tenant/stock/history/${encodeURIComponent(itemId)}`, { query: { ...query }, signal })),
  adjustments: (query: { search: string; page: number }, signal?: AbortSignal) => data(api.get<ApiAnswer<AdjustmentPage>>('/tenant/stock/adjustments', { query, signal })),
  adjustment: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<Adjustment>>(`/tenant/stock/adjustments/${encodeURIComponent(id)}`, { signal })),
  /** The same `requestId` never changes the stock twice. */
  adjust: (request: AdjustmentRequest, requestId: string) => data(api.post<ApiAnswer<Adjustment>>('/tenant/stock/adjustments', request, { headers: { 'Idempotency-Key': requestId } })),
  reverse: (id: string) => data(api.post<ApiAnswer<Adjustment>>(`/tenant/stock/adjustments/${encodeURIComponent(id)}/reverse`)),
};
