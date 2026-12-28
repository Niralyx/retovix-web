import { XlsxWriter } from '@/features/data-export/utils/xlsx';
import type { Expense } from '../services/expenses.service';
import { paidFrom, STATUSES } from './expense-text';

const COLUMNS = ['Number', 'Date', 'Name', 'Category', 'Description', 'Paid from', 'Store', 'Status', 'Amount', 'Added by', 'Approved by', 'Reversed because'];

export function expenseSheet(expenses: Expense[]) {
  const file = new XlsxWriter();
  file.startSheet('Expenses', COLUMNS);
  file.addRows(expenses.map((one) => [one.number, one.date, one.name, one.category, one.note, paidFrom(one), one.branch, STATUSES[one.status].label, one.amount, one.createdBy, one.approvedBy, one.reversal?.reason ?? '']));
  return file.finish();
}
