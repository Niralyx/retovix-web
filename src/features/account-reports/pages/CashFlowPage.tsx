import { ArrowDownUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ReportDownload } from '@/components/shared/download';
import { ROUTES } from '@/config/routes';
import { nameOf } from '@/features/accounts/components/account-kinds';
import { useMoney } from '@/features/onboarding';
import { formatDay } from '@/features/organization/utils/format';
import { ReportAnswer, ReportTable } from '@/features/reports/components/ReportTable';
import { AccountDaysField } from '../components/AccountDaysField';
import { AccountReportFrame } from '../components/AccountReportFrame';
import { CashFlowPaper } from '../components/ReportPapers';
import { useAccountDays } from '../hooks/useAccountDays';
import { useCashFlow } from '../hooks/useAccountReports';
import { accountReportsService, type FlowLine } from '../services/account-reports.service';
import { flowText } from '../utils/report-text';

/** Where the money of all accounts came from, and where it went. */
export function CashFlowPage() {
  const state = useAccountDays();
  const { days } = state;
  const report = useCashFlow(days);
  const { format } = useMoney();
  const flowTable = (title: string, side: 'in' | 'out', lines: FlowLine[], total: number) => (
    <ReportTable
      title={title} rows={lines} keyOf={(line) => flowText(line, side)} total={['Total', format(total)]}
      columns={[{ title: side === 'in' ? 'From' : 'For', cell: (line) => <span className="break-words">{flowText(line, side)}</span> }, { title: 'Amount', number: true, cell: ({ amount }) => format(amount) }]}
    />
  );
  return (
    <AccountReportFrame
      title="Cash Flow" icon={ArrowDownUp} then="Then you see here where your money comes from and goes to." state={state} report={report} filters={<AccountDaysField state={state} />}
      download={days && (
        <ReportDownload
          name={`Cash flow ${days.from} to ${days.to}`} disabled={!report.data} load={() => accountReportsService.cashFlow(days)}
          sheet={async (flow) => (await import('../utils/report-files')).cashFlowSheet(flow)} paper={(flow) => <CashFlowPaper flow={flow} />}
        />
      )}
    >
      {({ from, to, opening, moneyIn, moneyOut, closing, comesFrom, goesTo, accounts, days: byDay }) => (
        <>
          <ReportAnswer
            value={format(closing)} text={`in all accounts on ${formatDay(to)}`}
            facts={[{ label: `Start, ${formatDay(from)}`, value: format(opening) }, { label: 'Money in', value: format(moneyIn) }, { label: 'Money out', value: format(moneyOut) }]}
          />
          <div className="grid items-start gap-8 lg:grid-cols-2">
            {flowTable('Money in', 'in', comesFrom, moneyIn)}
            {flowTable('Money out', 'out', goesTo, moneyOut)}
          </div>
          <ReportTable
            title="By account" hint="Open an account to see every movement. Money between your own accounts is neither in nor out." rows={accounts} keyOf={({ id }) => id}
            columns={[
              { title: 'Account', cell: (one) => <Link to={`${ROUTES.statement}?${new URLSearchParams({ account: one.id, from: days?.from ?? from, to }).toString()}`} className="font-medium break-words hover:underline">{nameOf(one)}</Link> },
              { title: 'Start', number: true, from: 'lg', cell: (one) => format(one.opening) }, { title: 'Money in', number: true, from: 'md', cell: (one) => format(one.moneyIn) }, { title: 'Money out', number: true, from: 'md', cell: (one) => format(one.moneyOut) },
              { title: 'Between accounts', number: true, from: 'lg', cell: (one) => format(one.moved) }, { title: 'End', number: true, cell: (one) => <span className="font-medium">{format(one.closing)}</span> },
            ]}
            total={['Total', format(opening), format(moneyIn), format(moneyOut), format(0), format(closing)]}
          />
          {byDay.length > 0 && (
            <ReportTable
              title="By day" hint="An entry that was reversed is taken off on the day it was reversed." rows={byDay} keyOf={({ date }) => date}
              columns={[
                { title: 'Date', cell: ({ date }) => <span className="whitespace-nowrap">{formatDay(date)}</span> }, { title: 'Money in', number: true, cell: (one) => format(one.moneyIn) },
                { title: 'Money out', number: true, cell: (one) => format(one.moneyOut) }, { title: 'Balance', number: true, from: 'md', cell: (one) => <span className="font-medium">{format(one.closing)}</span> },
              ]}
            />
          )}
        </>
      )}
    </AccountReportFrame>
  );
}
