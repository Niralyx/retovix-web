import { nameOf } from '@/features/accounts/components/account-kinds';
import { XlsxWriter } from '@/features/data-export/utils/xlsx';
import type { CashFlow, Statement } from '../services/account-reports.service';
import { flowText, lineNote, lineText } from './report-text';

export function statementSheet({ account, from, to, opening, moneyIn, moneyOut, closing, items }: Statement) {
  const file = new XlsxWriter();
  file.startSheet('Statement', ['Date', 'Details', 'Number', 'Money in', 'Money out', 'Balance']);
  file.addRows([
    [from, `${nameOf(account)}: start balance`, '', '', '', opening],
    ...items.map((line) => [line.date, `${line.isBack ? 'Reversed: ' : ''}${lineText(line)}`, lineNote(line), line.moneyIn || '', line.moneyOut || '', line.balance]),
    [to, 'End balance', '', moneyIn, moneyOut, closing],
  ]);
  return file.finish();
}

export function cashFlowSheet({ from, to, opening, moneyIn, moneyOut, closing, comesFrom, goesTo, accounts, days }: CashFlow) {
  const file = new XlsxWriter();
  file.startSheet('Cash flow', [`${from} to ${to}`, 'Amount']);
  file.addRows([
    ['Start balance', opening], ...comesFrom.map((line) => [flowText(line, 'in'), line.amount]), ['Money in', moneyIn],
    ...goesTo.map((line) => [flowText(line, 'out'), line.amount]), ['Money out', moneyOut], ['End balance', closing],
  ]);
  file.startSheet('Accounts', ['Account', 'Start balance', 'Money in', 'Money out', 'Between accounts', 'End balance']);
  file.addRows(accounts.map((one) => [nameOf(one), one.opening, one.moneyIn, one.moneyOut, one.moved, one.closing]));
  file.startSheet('Days', ['Date', 'Money in', 'Money out', 'Balance']);
  file.addRows(days.map((one) => [one.date, one.moneyIn, one.moneyOut, one.closing]));
  return file.finish();
}
