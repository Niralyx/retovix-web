import { api, type ApiAnswer } from '@/services/api';

/** Between two accounts, or money that the owner puts in or takes out. */
export type TransferKind = 'transfer' | 'owner_in' | 'owner_out';

/** Days are "2026-04-01". The owner has no account; with `sessionId` the drawer of an open register is the other side without one. */
export interface TransferRequest {
  kind: TransferKind;
  date: string;
  amount: number;
  fromId: string | null;
  toId: string | null;
  sessionId: string | null;
  note: string;
}
export interface Transfer {
  id: string;
  number: string;
  kind: TransferKind;
  date: string;
  amount: number;
  /** Name of the account. Empty: the owner. */
  from: string;
  to: string;
  /** Empty: without a register. */
  register: string;
  registerSide: 'from' | 'to' | null;
  note: string;
  createdBy: string;
  createdAt: string;
  reversal: { at: string; by: string; reason: string } | null;
}
export interface TransferFilter {
  search: string;
  from?: string;
  to?: string;
  kind?: TransferKind;
  accountId?: string;
}
export interface TransfersQuery extends TransferFilter {
  page: number;
}
export interface TransferPage {
  items: Transfer[];
  total: number;
  page: number;
  pageSize: number;
  /** Of everything that was found, without the reversed ones. */
  ownerIn: number;
  ownerOut: number;
}
export interface OpenRegister {
  sessionId: string;
  name: string;
  branch: string;
}

const URL = '/tenant/transfers';
const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;

export const moneyTransfersService = {
  registers: async (signal?: AbortSignal) => (await data(api.get<ApiAnswer<{ registers: OpenRegister[] }>>(`${URL}/options`, { signal }))).registers,
  list: (query: TransfersQuery, signal?: AbortSignal) => data(api.get<ApiAnswer<TransferPage>>(URL, { query: { ...query }, signal })),
  file: (filter: TransferFilter) => data(api.get<ApiAnswer<Pick<TransferPage, 'items' | 'total'>>>(`${URL}/file`, { query: { ...filter } })),
  one: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<Transfer>>(`${URL}/${id}`, { signal })),
  /** The same `requestId` again does not save it twice. */
  add: (transfer: TransferRequest, requestId: string) => data(api.post<ApiAnswer<Transfer>>(URL, transfer, { headers: { 'Idempotency-Key': requestId } })),
  reverse: (id: string, reason: string) => data(api.post<ApiAnswer<Transfer>>(`${URL}/${id}/reverse`, { reason })),
};
