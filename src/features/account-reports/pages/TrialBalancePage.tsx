import { Scale } from 'lucide-react';
import { ReportDownload } from '@/components/shared/download';
import { useMoney } from '@/features/onboarding';
import { formatDay } from '@/features/organization/utils/format';
import { ReportTable } from '@/features/reports/components/ReportTable';
import { AccountDayField } from '../components/AccountDaysField';
import { AccountReportFrame } from '../components/AccountReportFrame';
import { TrialBalancePaper } from '../components/BalancePapers';
import { useAccountDays } from '../hooks/useAccountDays';
import { useTrialBalance } from '../hooks/useAccountReports';
import { accountReportsService } from '../services/account-reports.service';
import { trialText } from '../utils/balance-text';

/** Every total since the start, as debit or credit. */
export function TrialBalancePage() {
  const state = useAccountDays();
  const { day } = state;
  const report = useTrialBalance(day);
  const { format } = useMoney();
  const orEmpty = (value: number) => (value ? format(value) : '');
  return (
    <AccountReportFrame
      title="Trial Balance" icon={Scale} then="Then you see here that debit and credit are equal." state={state} report={report} filters={<AccountDayField state={state} />}
      download={day && (
        <ReportDownload
          name={`Trial balance ${day}`} disabled={!report.data} load={() => accountReportsService.trialBalance(day)}
          sheet={async (trial) => (await import('../utils/balance-files')).trialBalanceSheet(trial)} paper={(trial) => <TrialBalancePaper trial={trial} />}
        />
      )}
    >
      {({ startDate, date, rows, total, stock }) => (
        <div>
          <ReportTable
            title={`On ${formatDay(date)}`} hint={`Everything since ${formatDay(startDate)}. Both totals are always equal.`} rows={rows} keyOf={({ row, name }) => `${row} ${name}`}
            columns={[
              { title: 'Name', cell: (row) => { const { text, hint } = trialText(row); return <><p className="font-medium break-words">{text}</p>{hint && <p className="text-xs text-muted">{hint}</p>}</>; } },
              { title: 'Debit', number: true, cell: ({ debit }) => orEmpty(debit) }, { title: 'Credit', number: true, cell: ({ credit }) => orEmpty(credit) },
            ]}
            total={['Total', format(total), format(total)]}
          />
          <p className="px-4 py-3 text-sm text-muted md:px-6">Stock on this day, at cost: <span className="font-semibold text-foreground tabular-nums">{format(stock)}</span>. It is not in the totals. The balance sheet uses it.</p>
        </div>
      )}
    </AccountReportFrame>
  );
}
