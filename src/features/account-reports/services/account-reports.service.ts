import type { Account } from '@/features/accounts/services/accounts.service';
import type { PaymentMethod } from '@/features/sales';
import { api, type ApiAnswer } from '@/services/api';

type NamedAccount = Pick<Account, 'id' | 'name' | 'kind' | 'last4'>;

export interface Days {
  from: string;
  to: string;
}
export interface StatementLine {
  date: string;
  /** Bills, returns and closings are the sum of a day. */
  source: 'bills' | 'returns' | 'closings' | 'expenses' | 'income' | 'transfers';
  /** Of bills and returns. */
  method: PaymentMethod | null;
  /** The expense, income or transfer. */
  recordId: string | null;
  number: string;
  /** Name of the expense or income, description of the transfer. */
  text: string;
  /** The other account of a transfer. Empty: the owner. */
  other: string;
  /** It was a mistake, and this line takes it back. */
  isBack: boolean;
  moneyIn: number;
  moneyOut: number;
  /** After this line. */
  balance: number;
}
/** `from` is later than asked for when the account began later. */
export interface Statement extends Days {
  account: NamedAccount;
  opening: number;
  moneyIn: number;
  moneyOut: number;
  closing: number;
  /** Oldest first. */
  items: StatementLine[];
  total: number;
  page: number;
  pageSize: number;
}
export interface FlowLine {
  group: 'sales' | 'income' | 'owner' | 'cash_difference' | 'new_accounts' | 'refunds' | 'expenses';
  /** Of sales and refunds. */
  method: PaymentMethod | null;
  /** Category of an expense or income. */
  name: string;
  /** Less than 0 when more was reversed than added on these days. */
  amount: number;
}
export interface FlowAccount extends NamedAccount {
  opening: number;
  moneyIn: number;
  moneyOut: number;
  /** To and from other accounts. All together: 0. */
  moved: number;
  closing: number;
}
export interface CashFlow extends Days {
  opening: number;
  moneyIn: number;
  moneyOut: number;
  closing: number;
  comesFrom: FlowLine[];
  goesTo: FlowLine[];
  accounts: FlowAccount[];
  /** Newest first, without days on which nothing happened. */
  days: { date: string; moneyIn: number; moneyOut: number; closing: number }[];
}

export const accountReportsService = {
  /** Without a page: all lines, for a file. */
  statement: async (accountId: string, query: Days & { page?: number }, signal?: AbortSignal) => (await api.get<ApiAnswer<Statement>>(`/tenant/accounts/${accountId}/statement`, { query: { ...query }, signal })).data,
  cashFlow: async (days: Days, signal?: AbortSignal) => (await api.get<ApiAnswer<CashFlow>>('/tenant/accounts/cash-flow', { query: { ...days }, signal })).data,
};
