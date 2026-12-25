import { api, type ApiAnswer } from '@/services/api';

export type PaymentMethod = 'cash' | 'card' | 'upi';
export interface Discount {
  type: 'amount' | 'percent';
  value: number;
}

export interface PosItem {
  variantId: string;
  name: string;
  sku: string;
  unit: string;
  /** Digits after the point that its quantity may have. */
  decimals: number;
  price: number | null;
  /** Null: its stock is not counted. */
  onHand: number | null;
  thumbnail: string | null;
}
export interface PosItemPage {
  items: PosItem[];
  total: number;
  page: number;
  pageSize: number;
}
export interface PosStart {
  sessionId: string;
  register: string;
  branch: string;
  categories: { id: string; name: string }[];
  /** Why a shop in India charges no GST. */
  tax: 'charged' | 'no_gstin' | 'composition';
}
export interface PosItemsQuery {
  sessionId: string;
  search: string;
  categoryId?: string;
  page: number;
}

export interface QuoteRequest {
  sessionId: string;
  lines: { variantId: string; quantity: number; discount: Discount | null }[];
  /** On the whole bill. */
  discount: Discount | null;
}
export interface Totals {
  subtotal: number;
  discount: number;
  /** The prices already contain the taxes. */
  taxInclusive: boolean;
  taxes: { name: string; ratePercent: number; taxable: number; amount: number }[];
  tax: number;
  total: number;
}
export interface Quote extends Totals {
  /** `net` is the line after its own discount. */
  lines: { variantId: string; price: number; amount: number; discount: number; net: number; onHand: number | null }[];
}
export interface PaymentRequest {
  method: PaymentMethod;
  /** Cash: what the customer gave, before the change. */
  amount: number;
  reference: string;
}
export interface CheckoutRequest extends QuoteRequest {
  payments: PaymentRequest[];
  /** The total that the cashier saw. */
  expectedTotal: number;
}

export interface Sale extends Totals {
  id: string;
  number: string;
  /** The heading on paper, such as "Tax Invoice". */
  title: string;
  soldAt: string;
  branch: string;
  register: string;
  cashier: string;
  seller: { name: string; legalName: string; address: string[]; phone: string; taxNumber: string };
  lines: { name: string; sku: string; unit: string; hsnCode: string; quantity: number; price: number; amount: number; discount: number; taxRatePercent: number }[];
  payments: PaymentRequest[];
  received: number;
  change: number;
}
export interface SaleRow {
  id: string;
  number: string;
  soldAt: string;
  branch: string;
  register: string;
  cashier: string;
  itemsCount: number;
  methods: PaymentMethod[];
  total: number;
}
export interface SalePage {
  items: SaleRow[];
  total: number;
  page: number;
  pageSize: number;
}
export interface SalesQuery {
  search: string;
  page: number;
}

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;

/** The billing screen, and the bills it made. All money is calculated by the server. */
export const salesService = {
  start: (sessionId: string, signal?: AbortSignal) => data(api.get<ApiAnswer<PosStart>>(`/tenant/pos/sessions/${encodeURIComponent(sessionId)}`, { signal })),
  items: (query: PosItemsQuery, signal?: AbortSignal) => data(api.get<ApiAnswer<PosItemPage>>('/tenant/pos/items', { query: { ...query }, signal })),
  /** By the whole barcode or SKU. */
  scan: (sessionId: string, code: string) => data(api.get<ApiAnswer<PosItem>>('/tenant/pos/scan', { query: { sessionId, code } })),
  quote: (request: QuoteRequest, signal?: AbortSignal) => data(api.post<ApiAnswer<Quote>>('/tenant/pos/quote', request, { signal })),
  /** The same `billId` never bills twice. */
  checkout: (request: CheckoutRequest, billId: string) => data(api.post<ApiAnswer<Sale>>('/tenant/pos/checkout', request, { headers: { 'Idempotency-Key': billId } })),
  list: (query: SalesQuery, signal?: AbortSignal) => data(api.get<ApiAnswer<SalePage>>('/tenant/sales', { query: { ...query }, signal })),
  get: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<Sale>>(`/tenant/sales/${encodeURIComponent(id)}`, { signal })),
};
