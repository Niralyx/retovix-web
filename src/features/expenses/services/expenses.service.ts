import type { AccountKind } from '@/features/accounts/services/accounts.service';
import { api, type ApiAnswer } from '@/services/api';

export type ExpenseStatus = 'pending' | 'approved' | 'reversed';

/** Days are "2026-04-01". Paid from an account or, with `sessionId`, from the drawer of an open register. */
export interface ExpenseRequest {
  name: string;
  categoryId: string;
  date: string;
  amount: number;
  branchId: string;
  accountId: string | null;
  sessionId: string | null;
  note: string;
}
export interface Expense extends Omit<ExpenseRequest, 'accountId'> {
  id: string;
  number: string;
  category: string;
  /** Goods to sell: not a cost until they are sold. */
  stock: boolean;
  branch: string;
  accountId: string;
  account: string;
  /** Empty: not from a register. */
  register: string;
  status: ExpenseStatus;
  createdBy: string;
  createdAt: string;
  approvedBy: string;
  approvedAt: string | null;
  reversal: { at: string; by: string; reason: string } | null;
}
export interface ExpenseFilter {
  search: string;
  from?: string;
  to?: string;
  categoryId?: string;
  branchId?: string;
  status?: ExpenseStatus;
}
export interface ExpensesQuery extends ExpenseFilter {
  page: number;
}
export interface ExpensePage {
  items: Expense[];
  total: number;
  page: number;
  pageSize: number;
  /** Of everything that was found, not only this page. */
  approvedAmount: number;
  pendingAmount: number;
}
/** `total` is higher than the number of items when there are too many for one file. */
export type ExpenseFile = Pick<ExpensePage, 'items' | 'total'>;
export interface ExpenseOptions {
  /** False: the accounts must be set up first. */
  ready: boolean;
  today: string;
  stores: { id: string; name: string }[];
  categories: { id: string; name: string; stock: boolean; active: boolean }[];
  accounts: { id: string; name: string; kind: AccountKind; last4: string; openedOn: string }[];
  /** Open now. */
  registers: { sessionId: string; name: string; branchId: string; branch: string }[];
}
export interface CategoryRequest {
  name: string;
  description: string;
  active: boolean;
}
export interface ExpenseCategory extends CategoryRequest {
  id: string;
  /** Goods to sell. It belongs to the app and cannot change. */
  stock: boolean;
  /** How many expenses use it. */
  records: number;
}

const URL = '/tenant/expenses';
const CATEGORIES = '/tenant/expense-categories';
const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;
const categories = async (answer: Promise<ApiAnswer<{ categories: ExpenseCategory[] }>>) => (await answer).data.categories;

export const expensesService = {
  options: (signal?: AbortSignal) => data(api.get<ApiAnswer<ExpenseOptions>>(`${URL}/options`, { signal })),
  list: (query: ExpensesQuery, signal?: AbortSignal) => data(api.get<ApiAnswer<ExpensePage>>(URL, { query: { ...query }, signal })),
  file: (filter: ExpenseFilter) => data(api.get<ApiAnswer<ExpenseFile>>(`${URL}/file`, { query: { ...filter } })),
  one: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<Expense>>(`${URL}/${id}`, { signal })),
  /** The same `requestId` again does not save it twice. */
  add: (expense: ExpenseRequest, requestId: string) => data(api.post<ApiAnswer<Expense>>(URL, expense, { headers: { 'Idempotency-Key': requestId } })),
  update: (id: string, expense: ExpenseRequest) => data(api.put<ApiAnswer<Expense>>(`${URL}/${id}`, expense)),
  approve: (id: string) => data(api.post<ApiAnswer<Expense>>(`${URL}/${id}/approve`)),
  reverse: (id: string, reason: string) => data(api.post<ApiAnswer<Expense>>(`${URL}/${id}/reverse`, { reason })),
  remove: (id: string) => data(api.delete<ApiAnswer<null>>(`${URL}/${id}`)),
  categories: (signal?: AbortSignal) => categories(api.get(CATEGORIES, { signal })),
  addCategory: (category: CategoryRequest) => categories(api.post(CATEGORIES, category)),
  updateCategory: (id: string, category: CategoryRequest) => categories(api.put(`${CATEGORIES}/${id}`, category)),
  removeCategory: (id: string) => categories(api.delete(`${CATEGORIES}/${id}`)),
};
