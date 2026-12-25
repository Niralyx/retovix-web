import { api, type ApiAnswer } from '@/services/api';

export interface CustomerRequest {
  name: string;
  /** E.164, or empty. */
  phone: string;
  /** In India the GSTIN, or empty. */
  taxNumber: string;
  address: string;
}
export interface Customer extends CustomerRequest {
  id: string;
  /** Without cancelled bills. */
  bills: number;
  /** Without what was paid back for returns. */
  spent: number;
  lastBillAt: string | null;
}
export interface CustomerPage {
  items: Customer[];
  total: number;
  page: number;
  pageSize: number;
}
export interface CustomersQuery {
  search: string;
  page: number;
}

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;
const customer = (id: string) => `/tenant/customers/${encodeURIComponent(id)}`;

/** Of the open business, for all its stores. */
export const customersService = {
  list: (query: CustomersQuery, signal?: AbortSignal) => data(api.get<ApiAnswer<CustomerPage>>('/tenant/customers', { query: { ...query }, signal })),
  get: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<Customer>>(customer(id), { signal })),
  add: (request: CustomerRequest) => data(api.post<ApiAnswer<Customer>>('/tenant/customers', request)),
  update: (id: string, request: CustomerRequest) => data(api.put<ApiAnswer<Customer>>(customer(id), request)),
  remove: (id: string) => api.delete(customer(id)),
};
