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

export interface TrialBalance {
  startDate: string;
  date: string;
  rows: {
    row: 'account' | 'stock_start' | 'purchases' | 'goods_unpaid' | 'tax' | 'sales' | 'returns' | 'income' | 'expense' | 'rounding' | 'cash_difference' | 'owner_start' | 'owner_in' | 'owner_out';
    /** Of an account, or of a category. */
    name: string;
    debit: number;
    credit: number;
  }[];
  /** Of debit, and of credit. */
  total: number;
  /** On that day, at cost. Not in the rows. */
  stock: number;
}
export interface BalanceSheet {
  startDate: string;
  date: string;
  /** `name` is of the account. `tax`: more was paid than collected. */
  has: { row: 'account' | 'stock' | 'tax'; name: string; amount: number }[];
  /** The same as `owesTotal` and `shareTotal` together. */
  hasTotal: number;
  /** `account`: it is below 0. `goods_unpaid`: received as stock, without an expense for it. */
  owes: { row: 'account' | 'goods_unpaid' | 'tax'; name: string; amount: number }[];
  owesTotal: number;
  /** A loss is less than 0. */
  share: { start: number; putIn: number; tookOut: number; profit: number };
  shareTotal: number;
  /** Since the start date. Sales and returns are without tax. */
  profit: { sales: number; returns: number; goodsCost: number; stockStart: number; purchases: number; stockNow: number; income: number; expenses: number; differences: number };
}

export const accountReportsService = {
  /** Without a page: all lines, for a file. */
  statement: async (accountId: string, query: Days & { page?: number }, signal?: AbortSignal) => (await api.get<ApiAnswer<Statement>>(`/tenant/accounts/${accountId}/statement`, { query: { ...query }, signal })).data,
  trialBalance: async (date: string, signal?: AbortSignal) => (await api.get<ApiAnswer<TrialBalance>>('/tenant/accounts/trial-balance', { query: { date }, signal })).data,
  balanceSheet: async (date: string, signal?: AbortSignal) => (await api.get<ApiAnswer<BalanceSheet>>('/tenant/accounts/balance-sheet', { query: { date }, signal })).data,
  cashFlow: async (days: Days, signal?: AbortSignal) => (await api.get<ApiAnswer<CashFlow>>('/tenant/accounts/cash-flow', { query: { ...days }, signal })).data,
};
