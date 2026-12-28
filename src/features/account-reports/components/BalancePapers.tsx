import { useMoney } from '@/features/onboarding';
import type { BalanceSheet, TrialBalance } from '../services/account-reports.service';
import { hasLines, owesLines, profitLines, shareLines, trialText, type SheetLine } from '../utils/balance-text';
import { Paper, PaperTable } from './ReportPapers';

export function TrialBalancePaper({ trial: { date, rows, total, stock } }: { trial: TrialBalance }) {
  const { format } = useMoney();
  const orEmpty = (value: number) => (value ? format(value) : '');
  return (
    <Paper title="Trial balance" days={{ from: date, to: date }}>
      <PaperTable
        head={['Name', 'Debit', 'Credit']}
        rows={[...rows.map((row, i) => ({ key: String(i), cells: [trialText(row).text, orEmpty(row.debit), orEmpty(row.credit)] })), { key: 'total', strong: true, cells: ['Total', format(total), format(total)] }]}
      />
      <p>Stock on this day, at cost: {format(stock)}. It is not in the totals.</p>
    </Paper>
  );
}

export function BalanceSheetPaper({ sheet }: { sheet: BalanceSheet }) {
  const { date, hasTotal, owesTotal, shareTotal, share } = sheet;
  const { format } = useMoney();
  const table = (title: string, lines: SheetLine[], total: number, totalText = 'Total') => (
    <PaperTable head={[title, 'Amount']} rows={[...lines.map(({ text, amount }) => ({ key: text, cells: [text, format(amount)] })), { key: 'total', strong: true, cells: [totalText, format(total)] }]} />
  );
  return (
    <Paper title="Balance sheet" days={{ from: date, to: date }}>
      {table('What you have (assets)', hasLines(sheet), hasTotal)}
      {table('What you owe (liabilities)', owesLines(sheet), owesTotal)}
      {table('Your share (equity)', shareLines(sheet), shareTotal)}
      {table('Profit so far', profitLines(sheet, format), share.profit, 'Profit')}
    </Paper>
  );
}
