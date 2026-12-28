import type { PaymentMethod } from '@/features/sales';
import { api, type ApiAnswer } from '@/services/api';

export interface ReportOptions {
  /** That the person may see. */
  stores: { id: string; name: string }[];
  /** In the timezone of the business. */
  today: string;
}
export interface ReportQuery {
  from: string;
  to: string;
  /** Undefined: all stores. */
  branchId: string | undefined;
}
export interface StockReportQuery {
  date: string;
  branchId: string | undefined;
}
export type ItemSort = 'amount' | 'quantity';

export interface SalesSum {
  bills: number;
  sales: number;
  returns: number;
  /** Sales minus returns, with tax. */
  net: number;
  tax: number;
}
export interface SalesReport {
  totals: SalesSum;
  /** Newest first, without days on which nothing happened. */
  days: (SalesSum & { date: string })[];
  payments: { method: PaymentMethod; received: number; refunded: number; net: number }[];
}
export interface ItemReport {
  /** At most 500. */
  items: { variantId: string; name: string; sku: string; unit: string; quantity: number; amount: number }[];
  total: number;
}
export interface TaxSum {
  taxable: number;
  cgst: number;
  sgst: number;
  tax: number;
}
export interface TaxReport {
  totals: TaxSum;
  rounding: number;
  rates: (TaxSum & { name: string; ratePercent: number })[];
  hsn: (TaxSum & { hsnCode: string; unit: string; ratePercent: number; quantity: number })[];
}

export interface ProfitSum {
  /** Without tax. */
  sales: number;
  cost: number;
  profit: number;
}
export interface ProfitReport {
  totals: { sales: number; cost: number; grossProfit: number; lostGoods: number; expenses: number; income: number; result: number };
  /** Newest first. */
  days: (ProfitSum & { date: string })[];
  /** Most profit first, at most 500. */
  items: (ProfitSum & { variantId: string; name: string; sku: string })[];
  total: number;
  /** Items sold without a cost price. */
  withoutCost: number;
}
export interface CashierSum {
  bills: number;
  sales: number;
  returns: number;
  net: number;
  discounts: number;
  cancelledBills: number;
  cancelledAmount: number;
}
export interface CashierReport {
  totals: CashierSum;
  cashiers: (CashierSum & { id: string; name: string })[];
  registers: { registerId: string; register: string; store: string; closings: number; over: number; short: number }[];
}
export interface StockPart {
  /** Empty: without a category. */
  name: string;
  items: number;
  value: number;
}
export interface StockReport {
  value: number;
  stores: StockPart[];
  categories: StockPart[];
  /** Highest value first, at most 500. */
  items: { variantId: string; name: string; sku: string; unit: string; quantity: number; unitCost: number; value: number }[];
  total: number;
  withoutCost: number;
}

const get = async <T>(name: string, query: Record<string, string | undefined>, signal?: AbortSignal) => (await api.get<ApiAnswer<T>>(`/tenant/reports/${name}`, { query, signal })).data;

/** Of the open business. */
export const reportsService = {
  options: (signal?: AbortSignal) => get<ReportOptions>('options', {}, signal),
  sales: (query: ReportQuery, signal?: AbortSignal) => get<SalesReport>('sales', { ...query }, signal),
  items: (query: ReportQuery & { sort: ItemSort }, signal?: AbortSignal) => get<ItemReport>('items', { ...query }, signal),
  profit: (query: ReportQuery, signal?: AbortSignal) => get<ProfitReport>('profit', { ...query }, signal),
  cashiers: (query: ReportQuery, signal?: AbortSignal) => get<CashierReport>('cashiers', { ...query }, signal),
  stock: (query: StockReportQuery, signal?: AbortSignal) => get<StockReport>('stock', { ...query }, signal),
  tax: (query: ReportQuery, signal?: AbortSignal) => get<TaxReport>('tax', { ...query }, signal),
};
