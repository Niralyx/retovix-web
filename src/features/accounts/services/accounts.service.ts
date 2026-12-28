import { api, type ApiAnswer } from '@/services/api';

export type AccountKind = 'cash' | 'bank' | 'upi' | 'card';

/** Days are "2026-04-01". Cash of bills goes to the first account, card and UPI to the second. */
export interface StartRequest {
  startDate: string;
  cashBalance: number;
  bankName: string;
  bankLast4: string;
  /** Less than 0 for an overdraft. */
  bankBalance: number;
}
export interface AccountRequest {
  name: string;
  /** The last 4 digits of its number, or empty. */
  last4: string;
  /** In the morning of `openedOn`. */
  openingBalance: number;
  openedOn: string;
}
export interface NewAccountRequest extends AccountRequest {
  kind: AccountKind;
}
/** Which account the money of bills goes to, from a day on. */
export interface SalesRoute {
  from: string;
  cash: string;
  upi: string;
  card: string;
}
export interface Account extends NewAccountRequest {
  id: string;
  /** Since its start. */
  moneyIn: number;
  moneyOut: number;
  balance: number;
  active: boolean;
  /** Bills, expenses, income or transfers used it at some time, so it cannot be deleted. */
  used: boolean;
}
export interface Accounts {
  /** In the timezone of the business. */
  today: string;
  /** Null: the accounts are not set up yet. */
  startDate: string | null;
  sales: SalesRoute | null;
  accounts: Account[];
  total: number;
}

const data = async (answer: Promise<ApiAnswer<Accounts>>) => (await answer).data;

/** Every change answers with the whole list. */
export const accountsService = {
  list: (signal?: AbortSignal) => data(api.get('/tenant/accounts', { signal })),
  start: (request: StartRequest) => data(api.post('/tenant/accounts/start', request)),
  add: (account: NewAccountRequest) => data(api.post('/tenant/accounts', account)),
  update: (id: string, account: AccountRequest) => data(api.put(`/tenant/accounts/${id}`, account)),
  setActive: (id: string, active: boolean) => data(api.patch(`/tenant/accounts/${id}/status`, { active })),
  remove: (id: string) => data(api.delete(`/tenant/accounts/${id}`)),
  setStartDate: (startDate: string) => data(api.put('/tenant/accounts/start-date', { startDate })),
  setSales: (route: SalesRoute) => data(api.put('/tenant/accounts/sales', route)),
};
