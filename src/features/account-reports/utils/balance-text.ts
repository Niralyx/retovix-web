import type { BalanceSheet, TrialBalance } from '../services/account-reports.service';

type TrialRow = TrialBalance['rows'][number];

/** Names for the shop. `hint` says where the number comes from. */
export function trialText({ row, name, debit }: TrialRow): { text: string; hint?: string } {
  switch (row) {
    case 'account': return { text: name, hint: debit ? 'Account' : 'Account, overdrawn' };
    case 'stock_start': return { text: 'Stock at the start', hint: 'At cost' };
    case 'purchases': return { text: 'Goods bought' };
    case 'goods_unpaid': return { text: 'Goods received, not paid yet' };
    case 'tax': return debit ? { text: 'GST paid ahead' } : { text: 'GST to pay', hint: 'From your bills' };
    case 'sales': return { text: 'Sales', hint: 'Without GST' };
    case 'returns': return { text: 'Returns', hint: 'Without GST' };
    case 'income': return { text: name, hint: 'Income' };
    case 'expense': return { text: name, hint: 'Expense' };
    case 'rounding': return { text: 'Rounding of bills' };
    case 'cash_difference': return { text: debit ? 'Cash missing at closings' : 'Too much cash at closings' };
    case 'owner_start': return { text: 'Your money and stock at the start' };
    case 'owner_in': return { text: 'Owner put in' };
    case 'owner_out': return { text: 'Owner took out' };
  }
}

export interface SheetLine {
  text: string;
  hint?: string;
  amount: number;
  /** Something to look at. Money that is only taken off is not. */
  isBad?: boolean;
}

export const hasLines = ({ has }: BalanceSheet): SheetLine[] => has.map(({ row, name, amount }) => ({
  amount, ...(row === 'account' ? { text: name } : row === 'stock' ? { text: 'Stock', hint: 'What your goods cost you' } : { text: 'GST paid ahead', hint: 'You paid more than your bills had' }),
}));

export const owesLines = ({ owes }: BalanceSheet): SheetLine[] => owes.map(({ row, name, amount }) => ({
  amount,
  ...(row === 'account' ? { text: name, hint: 'Overdrawn' } : row === 'goods_unpaid' ? { text: 'Goods received, not paid yet', hint: 'When you pay, add an expense with the category Stock Purchase' }
    : { text: 'GST to pay', hint: 'From your bills. GST on your purchases is not taken off' }),
}));

/** Lines that are 0 are left out, but never the start and the profit. */
export const shareLines = ({ share: { start, putIn, tookOut, profit } }: BalanceSheet): SheetLine[] => [
  { text: 'Money and stock at the start', amount: start }, ...(putIn ? [{ text: 'Owner put in', amount: putIn }] : []), ...(tookOut ? [{ text: 'Owner took out', amount: -tookOut }] : []), { text: profit < 0 ? 'Loss so far' : 'Profit so far', amount: profit, isBad: profit < 0 },
];

export const profitLines = ({ profit: { sales, returns, goodsCost, stockStart, purchases, stockNow, income, expenses, differences } }: BalanceSheet, format: (amount: number) => string): SheetLine[] => [
  { text: 'Sales', hint: 'Without GST', amount: sales }, ...(returns ? [{ text: 'Returns', hint: 'Without GST', amount: -returns }] : []),
  { text: 'Cost of goods', hint: `Stock at the start ${format(stockStart)} + bought ${format(purchases)} - stock now ${format(stockNow)}`, amount: goodsCost ? -goodsCost : 0 },
  ...(expenses ? [{ text: 'Expenses', amount: -expenses }] : []), ...(income ? [{ text: 'Other income', amount: income }] : []), ...(differences ? [{ text: 'Rounding and cash differences', amount: differences }] : []),
];
