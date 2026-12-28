import { XlsxWriter } from '@/features/data-export/utils/xlsx';
import type { RecordKind } from '../data/kinds';
import type { MoneyRecord } from '../services/money-records.service';
import { accountOf, STATUSES } from './record-text';

const columns = (account: string) => ['Number', 'Date', 'Name', 'Category', 'Description', account, 'Store', 'Status', 'Amount', 'Added by', 'Approved by', 'Reversed because'];

export function recordSheet({ many, account }: Pick<RecordKind, 'many' | 'account'>, records: MoneyRecord[]) {
  const file = new XlsxWriter();
  file.startSheet(many, columns(account));
  file.addRows(records.map((one) => [one.number, one.date, one.name, one.category, one.note, accountOf(one), one.branch, STATUSES[one.status].label, one.amount, one.createdBy, one.approvedBy, one.reversal?.reason ?? '']));
  return file.finish();
}
