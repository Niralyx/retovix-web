import type { PaymentMethod } from '@/features/sales/services/sales.service';
import { api, type ApiAnswer } from '@/services/api';

export interface RegisterRequest {
  name: string;
  /** Short, for its bill numbers. */
  code: string;
  branchId: string;
  active: boolean;
}
export interface Register extends RegisterRequest {
  id: string;
  branch: string;
  /** It cannot be opened until its store is open again. */
  storeClosed: boolean;
  /** Was opened before: it keeps its store and cannot be deleted. */
  used: boolean;
  session: { id: string; openedAt: string; openedBy: string } | null;
}
/** Can be opened, or is open. */
export const isUsable = ({ active, storeClosed, session }: Register) => (active && !storeClosed) || session !== null;
export interface Registers {
  registers: Register[];
  /** Stores to choose from. */
  branches: { id: string; name: string }[];
}

export interface SessionRow {
  id: string;
  registerId: string;
  register: string;
  branch: string;
  status: 'open' | 'closed';
  openedAt: string;
  openedBy: string;
  openingCash: number;
  closedAt: string | null;
  closedBy: string;
  /** These three are null while the register is open. */
  expectedCash: number | null;
  countedCash: number | null;
  difference: number | null;
}
export interface Session extends SessionRow {
  moves: { type: 'in' | 'out'; amount: number; reason: string; at: string; by: string }[];
  note: string;
  /** Bills of this session, without the cancelled ones. */
  salesCount: number;
  cancelledCount: number;
  /** Null while the register is open. */
  cashSales: number | null;
  returnsCount: number;
  /** Null while the register is open. */
  cashRefunds: number | null;
  /** Null while the register is open. */
  closing: {
    /** Only the methods that were used. `net`: received minus refunded. */
    payments: { method: PaymentMethod; received: number; refunded: number; net: number }[];
    total: number;
    discounts: number;
    cancelled: number;
  } | null;
}
export interface SessionPage {
  items: SessionRow[];
  total: number;
  page: number;
  pageSize: number;
}
export interface SessionQuery {
  status: 'open' | 'closed' | 'all';
  page: number;
}

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;
const register = (id: string) => `/tenant/registers/${encodeURIComponent(id)}`;
const session = (id: string) => `/tenant/register-sessions/${encodeURIComponent(id)}`;

/** Billing counters of the open business, and the times they were open. */
export const registersService = {
  list: (signal?: AbortSignal) => data(api.get<ApiAnswer<Registers>>('/tenant/registers', { signal })),
  add: (request: RegisterRequest) => data(api.post<ApiAnswer<Registers>>('/tenant/registers', request)),
  update: (id: string, request: RegisterRequest) => data(api.put<ApiAnswer<Registers>>(register(id), request)),
  remove: (id: string) => data(api.delete<ApiAnswer<Registers>>(register(id))),
  open: (id: string, openingCash: number) => data(api.post<ApiAnswer<Session>>(`${register(id)}/open`, { openingCash })),
  sessions: (query: SessionQuery, signal?: AbortSignal) => data(api.get<ApiAnswer<SessionPage>>('/tenant/register-sessions', { query: { ...query }, signal })),
  session: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<Session>>(session(id), { signal })),
  /** The same `requestId` never moves the cash twice. */
  moveCash: (id: string, move: { type: 'in' | 'out'; amount: number; reason: string }, requestId: string) => data(api.post<ApiAnswer<Session>>(`${session(id)}/cash`, move, { headers: { 'Idempotency-Key': requestId } })),
  close: (id: string, request: { countedCash: number; note: string }) => data(api.post<ApiAnswer<Session>>(`${session(id)}/close`, request)),
};
