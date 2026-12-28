import { Scale } from 'lucide-react';
import { ReportDownload } from '@/components/shared/download';
import { useMoney } from '@/features/onboarding';
import { formatDay } from '@/features/organization/utils/format';
import { ReportAnswer, ReportTable } from '@/features/reports/components/ReportTable';
import { cn } from '@/lib/cn';
import { AccountDayField } from '../components/AccountDaysField';
import { AccountReportFrame } from '../components/AccountReportFrame';
import { BalanceSheetPaper } from '../components/BalancePapers';
import { useAccountDays } from '../hooks/useAccountDays';
import { useBalanceSheet } from '../hooks/useAccountReports';
import { accountReportsService } from '../services/account-reports.service';
import { hasLines, owesLines, profitLines, shareLines, type SheetLine } from '../utils/balance-text';

/** What the business has, what it owes, and what is left for the owner. */
export function BalanceSheetPage() {
  const state = useAccountDays();
  const { day } = state;
  const report = useBalanceSheet(day);
  const { format } = useMoney();
  const amountOf = (amount: number, isBad = amount < 0) => <span className={cn('whitespace-nowrap', isBad && 'text-danger')}>{format(amount)}</span>;
  const table = (title: string, lines: SheetLine[], total: number, { hint, totalText = 'Total' }: { hint?: string; totalText?: string } = {}) => (
    <ReportTable
      title={title} {...(hint && { hint })} rows={lines} keyOf={({ text }) => text} total={[totalText, amountOf(total)]}
      columns={[
        { title: 'Name', cell: (line) => <><p className="break-words">{line.text}</p>{line.hint && <p className="text-xs break-words text-muted">{line.hint}</p>}</> },
        { title: 'Amount', number: true, cell: ({ amount, isBad = false }) => amountOf(amount, isBad) },
      ]}
    />
  );
  return (
    <AccountReportFrame
      title="Balance Sheet" icon={Scale} then="Then you see here what your shop has and owes." state={state} report={report} filters={<AccountDayField state={state} />}
      download={day && (
        <ReportDownload
          name={`Balance sheet ${day}`} disabled={!report.data} load={() => accountReportsService.balanceSheet(day)}
          sheet={async (sheet) => (await import('../utils/balance-files')).balanceSheetFile(sheet, format)} paper={(sheet) => <BalanceSheetPaper sheet={sheet} />}
        />
      )}
    >
      {(sheet) => (
        <>
          <ReportAnswer value={format(sheet.shareTotal)} text={`is yours on ${formatDay(sheet.date)}`} facts={[{ label: 'You have', value: format(sheet.hasTotal) }, { label: 'You owe', value: format(sheet.owesTotal) }]} />
          <div className="grid items-start gap-8 lg:grid-cols-2">
            {table('What you have (assets)', hasLines(sheet), sheet.hasTotal)}
            <div className="flex flex-col gap-8">
              {table('What you owe (liabilities)', owesLines(sheet), sheet.owesTotal)}
              {table('Your share (equity)', shareLines(sheet), sheet.shareTotal)}
            </div>
          </div>
          {table('Profit so far', profitLines(sheet, format), sheet.share.profit, { hint: `Since ${formatDay(sheet.startDate)}, when your accounts began.`, totalText: sheet.share.profit < 0 ? 'Loss' : 'Profit' })}
        </>
      )}
    </AccountReportFrame>
  );
}
