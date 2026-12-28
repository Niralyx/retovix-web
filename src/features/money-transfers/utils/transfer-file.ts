import { XlsxWriter } from '@/features/data-export/utils/xlsx';
import type { Transfer } from '../services/money-transfers.service';
import { KINDS, placeOf } from './transfer-text';

export function transferSheet(transfers: Transfer[]) {
  const file = new XlsxWriter();
  file.startSheet('Money transfers', ['Number', 'Date', 'Kind', 'From', 'To', 'Amount', 'Description', 'Added by', 'Status', 'Reversed because']);
  file.addRows(transfers.map((one) => [one.number, one.date, KINDS[one.kind], placeOf(one, 'from'), placeOf(one, 'to'), one.amount, one.note, one.createdBy, one.reversal ? 'Reversed' : 'Done', one.reversal?.reason ?? '']));
  return file.finish();
}
