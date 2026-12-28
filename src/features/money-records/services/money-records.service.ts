import type { AccountKind } from '@/features/accounts/services/accounts.service';
import { api, type ApiAnswer } from '@/services/api';

export type RecordStatus = 'pending' | 'approved' | 'reversed';

/** Days are "2026-04-01". Paid from (or received in) an account or, with `sessionId`, the drawer of an open register. */
export interface RecordRequest {
  name: string;
  categoryId: string;
  date: string;
  amount: number;
  branchId: string;
  accountId: string | null;
  sessionId: string | null;
  note: string;
}
export interface MoneyRecord extends Omit<RecordRequest, 'accountId'> {
  id: string;
  number: string;
  category: string;
  /** Goods to sell: not a cost until they are sold. */
  stock: boolean;
  branch: string;
  accountId: string;
  account: string;
  /** Empty: without a register. */
  register: string;
  status: RecordStatus;
  createdBy: string;
  createdAt: string;
  approvedBy: string;
  approvedAt: string | null;
  reversal: { at: string; by: string; reason: string } | null;
}
export interface RecordFilter {
  search: string;
  from?: string;
  to?: string;
  categoryId?: string;
  branchId?: string;
  status?: RecordStatus;
}
export interface RecordsQuery extends RecordFilter {
  page: number;
}
export interface RecordPage {
  items: MoneyRecord[];
  total: number;
  page: number;
  pageSize: number;
  /** Of everything that was found, not only this page. */
  approvedAmount: number;
  pendingAmount: number;
}
/** `total` is higher than the number of items when there are too many for one file. */
export type RecordFile = Pick<RecordPage, 'items' | 'total'>;
export interface RecordOptions {
  /** False: the accounts must be set up first. */
  ready: boolean;
  today: string;
  stores: { id: string; name: string }[];
  categories: { id: string; name: string; stock: boolean; tax: boolean; active: boolean }[];
  accounts: { id: string; name: string; kind: AccountKind; last4: string; openedOn: string }[];
  /** Open now. */
  registers: { sessionId: string; name: string; branchId: string; branch: string }[];
}
export interface CategoryRequest {
  name: string;
  description: string;
  active: boolean;
}
export interface MoneyCategory extends CategoryRequest {
  id: string;
  /** Goods to sell. It belongs to the app and cannot change. */
  stock: boolean;
  /** Paying the GST of bills. It cannot change either. */
  tax: boolean;
  /** How many use it. */
  records: number;
}

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;
const categories = async (answer: Promise<ApiAnswer<{ categories: MoneyCategory[] }>>) => (await answer).data.categories;

const serviceOf = (URL: string, CATEGORIES: string) => ({
  options: (signal?: AbortSignal) => data(api.get<ApiAnswer<RecordOptions>>(`${URL}/options`, { signal })),
  list: (query: RecordsQuery, signal?: AbortSignal) => data(api.get<ApiAnswer<RecordPage>>(URL, { query: { ...query }, signal })),
  file: (filter: RecordFilter) => data(api.get<ApiAnswer<RecordFile>>(`${URL}/file`, { query: { ...filter } })),
  one: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<MoneyRecord>>(`${URL}/${id}`, { signal })),
  /** The same `requestId` again does not save it twice. */
  add: (record: RecordRequest, requestId: string) => data(api.post<ApiAnswer<MoneyRecord>>(URL, record, { headers: { 'Idempotency-Key': requestId } })),
  update: (id: string, record: RecordRequest) => data(api.put<ApiAnswer<MoneyRecord>>(`${URL}/${id}`, record)),
  approve: (id: string) => data(api.post<ApiAnswer<MoneyRecord>>(`${URL}/${id}/approve`)),
  reverse: (id: string, reason: string) => data(api.post<ApiAnswer<MoneyRecord>>(`${URL}/${id}/reverse`, { reason })),
  remove: (id: string) => data(api.delete<ApiAnswer<null>>(`${URL}/${id}`)),
  categories: (signal?: AbortSignal) => categories(api.get(CATEGORIES, { signal })),
  addCategory: (category: CategoryRequest) => categories(api.post(CATEGORIES, category)),
  updateCategory: (id: string, category: CategoryRequest) => categories(api.put(`${CATEGORIES}/${id}`, category)),
  removeCategory: (id: string) => categories(api.delete(`${CATEGORIES}/${id}`)),
});
export type RecordsService = ReturnType<typeof serviceOf>;

export const expensesService = serviceOf('/tenant/expenses', '/tenant/expense-categories');
export const incomeService = serviceOf('/tenant/income', '/tenant/income-categories');
