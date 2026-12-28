import { XlsxWriter } from '@/features/data-export/utils/xlsx';
import type { BalanceSheet, TrialBalance } from '../services/account-reports.service';
import { hasLines, owesLines, profitLines, shareLines, trialText, type SheetLine } from './balance-text';

export function trialBalanceSheet({ date, rows, total, stock }: TrialBalance) {
  const file = new XlsxWriter();
  file.startSheet('Trial balance', [`On ${date}`, 'Kind', 'Debit', 'Credit']);
  file.addRows([...rows.map((row) => { const { text, hint = '' } = trialText(row); return [text, hint, row.debit || '', row.credit || '']; }), ['Total', '', total, total], [], ['Stock on this day', 'At cost, not in the totals', stock]]);
  return file.finish();
}

export function balanceSheetFile(sheet: BalanceSheet, format: (amount: number) => string) {
  const file = new XlsxWriter();
  const cells = (lines: SheetLine[]) => lines.map(({ text, hint = '', amount }) => [text, hint, amount]);
  file.startSheet('Balance sheet', [`On ${sheet.date}`, '', 'Amount']);
  file.addRows([
    ['What you have (assets)'], ...cells(hasLines(sheet)), ['Total', '', sheet.hasTotal], [], ['What you owe (liabilities)'], ...cells(owesLines(sheet)), ['Total', '', sheet.owesTotal], [],
    ['Your share (equity)'], ...cells(shareLines(sheet)), ['Total', '', sheet.shareTotal],
  ]);
  file.startSheet('Profit', [`${sheet.startDate} to ${sheet.date}`, '', 'Amount']);
  file.addRows([...cells(profitLines(sheet, format)), ['Profit', '', sheet.share.profit]]);
  return file.finish();
}
