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

export interface SoldLine {
  name: string;
  sku: string;
  unit: string;
  hsnCode: string;
  quantity: number;
  price: number;
  amount: number;
  discount: number;
  taxRatePercent: number;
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
  lines: (SoldLine & {
    variantId: string;
    decimals: number;
    /** How much came back already. */
    returned: number;
    returnable: boolean;
    /** It can go back into the stock. */
    counted: boolean;
  })[];
  payments: PaymentRequest[];
  received: number;
  change: number;
  returns: { id: string; number: string; returnedAt: string; total: number }[];
}

export interface ReturnLine {
  variantId: string;
  quantity: number;
  /** False: damaged, so it does not go back into the stock. */
  restock: boolean;
}
export interface ReturnRequest {
  /** The open register that pays the money back. */
  sessionId: string;
  lines: ReturnLine[];
  reason: string;
  method: PaymentMethod;
  reference: string;
  /** The refund that the cashier saw. */
  expectedTotal: number;
}
export interface SaleReturn extends Totals, Pick<Sale, 'id' | 'number' | 'title' | 'branch' | 'register' | 'cashier' | 'seller'> {
  saleId: string;
  saleNumber: string;
  returnedAt: string;
  reason: string;
  /** Null: its stock is not counted. */
  lines: (SoldLine & { restocked: boolean | null })[];
  refund: PaymentRequest | null;
}
export interface ReturnRow {
  id: string;
  number: string;
  saleId: string;
  saleNumber: string;
  returnedAt: string;
  reason: string;
  cashier: string;
  method: PaymentMethod | null;
  total: number;
}
export interface ReturnPage {
  items: ReturnRow[];
  total: number;
  page: number;
  pageSize: number;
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
  /** Paid back for returns. */
  refunded: number;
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
  quoteReturn: (saleId: string, lines: ReturnLine[], signal?: AbortSignal) => data(api.post<ApiAnswer<Totals>>(`/tenant/sales/${encodeURIComponent(saleId)}/returns/quote`, { lines }, { signal })),
  /** The same `requestId` never pays back twice. */
  saveReturn: (saleId: string, request: ReturnRequest, requestId: string) => data(api.post<ApiAnswer<SaleReturn>>(`/tenant/sales/${encodeURIComponent(saleId)}/returns`, request, { headers: { 'Idempotency-Key': requestId } })),
  returns: (query: SalesQuery, signal?: AbortSignal) => data(api.get<ApiAnswer<ReturnPage>>('/tenant/returns', { query: { ...query }, signal })),
  getReturn: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<SaleReturn>>(`/tenant/returns/${encodeURIComponent(id)}`, { signal })),
};
