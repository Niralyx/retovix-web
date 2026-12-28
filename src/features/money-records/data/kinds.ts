import { HandCoins, Wallet, type LucideIcon } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { expensesService, incomeService, type RecordsService } from '../services/money-records.service';

/** Expenses and income share their pages. This is what differs. */
export interface RecordKind {
  id: 'expense' | 'income';
  service: RecordsService;
  routes: { list: string; one: string };
  icon: LucideIcon;
  one: string;
  many: string;
  /** Label of the account, and before its name in a sentence. */
  account: string;
  into: 'from' | 'into';
  chooseAccount: string;
  day: string;
  examples: { name: string; note: string; category: string; categoryNote: string };
  empty: string;
  setUp: string;
  /** Below the account while a register is chosen. */
  registerNow: string;
  /** Beside what a register paid or got. */
  registerDone: (register: string) => string;
  reversed: (amount: string, account: string) => string;
  /** What to do with the cash when it is deleted or reversed. */
  moveBack: (register: string, amount: string) => string;
}

export const EXPENSES: RecordKind = {
  id: 'expense', service: expensesService, routes: { list: ROUTES.expenses, one: ROUTES.expense }, icon: Wallet, one: 'Expense', many: 'Expenses',
  account: 'Paid From', into: 'from', chooseAccount: 'Choose what it was paid from', day: 'Paid On',
  examples: { name: 'e.g. Shop rent December', note: 'e.g. Paid to the owner of the building', category: 'e.g. Gas cylinders', categoryNote: 'e.g. For the oven' },
  empty: 'Rent, wages, electricity and everything else the shop pays for.', setUp: 'Then every expense is taken from the right one.',
  registerNow: 'This cash is taken out of the register now.', registerDone: (register) => `The cash has left ${register}.`,
  reversed: (amount, account) => `${amount} goes back into ${account} today.`, moveBack: (register, amount) => `If ${register} is still open, put ${amount} back into its drawer.`,
};
export const INCOME: RecordKind = {
  id: 'income', service: incomeService, routes: { list: ROUTES.income, one: ROUTES.incomeOne }, icon: HandCoins, one: 'Income', many: 'Income',
  account: 'Received In', into: 'into', chooseAccount: 'Choose where the money went', day: 'Received On',
  examples: { name: 'e.g. Recharge commission December', note: 'e.g. From the Airtel agency', category: 'e.g. Parking fees', categoryNote: 'e.g. From the shops next door' },
  empty: 'Money that does not come from bills, such as commission, rent, interest or scrap that you sold.', setUp: 'Then all income goes into the right one.',
  registerNow: 'Put this cash into the register now.', registerDone: (register) => `The cash is in ${register}.`,
  reversed: (amount, account) => `${amount} is taken out of ${account} today.`, moveBack: (register, amount) => `If ${register} is still open, take ${amount} out of its drawer.`,
};
