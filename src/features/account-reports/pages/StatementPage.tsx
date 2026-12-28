import { ScrollText } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ReportDownload } from '@/components/shared/download';
import { PageNav } from '@/components/shared/pagination';
import { Badge } from '@/components/ui/badge';
import { Dropdown } from '@/components/ui/fields';
import { ACCOUNT_KINDS, nameOf } from '@/features/accounts/components/account-kinds';
import { useMoney } from '@/features/onboarding';
import { formatDay } from '@/features/organization/utils/format';
import { ReportAnswer, ReportTable } from '@/features/reports/components/ReportTable';
import { cn } from '@/lib/cn';
import { AccountDaysField } from '../components/AccountDaysField';
import { AccountReportFrame } from '../components/AccountReportFrame';
import { StatementPaper } from '../components/ReportPapers';
import { useAccountDays } from '../hooks/useAccountDays';
import { useStatement } from '../hooks/useAccountReports';
import { accountReportsService, type StatementLine } from '../services/account-reports.service';
import { lineLink, lineNote, lineText } from '../utils/report-text';

/** Every movement of one account, with the balance after it. */
export function StatementPage() {
  const state = useAccountDays();
  const { all, days, page, change } = state;
  const account = all.find(({ id }) => id === state.accountId) ?? all[0];
  const report = useStatement(account?.id ?? null, days && { ...days, page });
  const { format } = useMoney();
  const orEmpty = (value: number) => (value ? format(value) : '');
  return (
    <AccountReportFrame
      title="Account Statement" icon={ScrollText} then="Then you see here what came in and went out." state={state} report={report}
      filters={<><Dropdown label="Account" hideLabel placeholder="Choose an account" className="w-full sm:w-56" value={account?.id ?? null} options={all.map((one) => ({ value: one.id, label: nameOf(one), icon: ACCOUNT_KINDS[one.kind].icon }))} onChange={(id) => change({ account: id ?? '' })} /><AccountDaysField state={state} /></>}
      download={account && days && (
        <ReportDownload
          name={`Statement ${account.name.replace(/[\\/:*?"<>|]+/g, ' ')} ${days.from} to ${days.to}`} disabled={!report.data} load={() => accountReportsService.statement(account.id, days)}
          sheet={async (statement) => (await import('../utils/report-files')).statementSheet(statement)} paper={(statement) => <StatementPaper statement={statement} />}
        />
      )}
    >
      {({ from, to, opening, moneyIn, moneyOut, closing, items, total, pageSize, page: shown, account: of }) => {
        const start = { date: from, balance: opening };
        const rows: (StatementLine | typeof start)[] = shown === 1 ? [start, ...items] : items;
        const isLine = (row: (typeof rows)[number]): row is StatementLine => 'source' in row;
        return (
          <>
            <ReportAnswer
              value={format(closing)} text={`in ${nameOf(of)} on ${formatDay(to)}`}
              facts={[{ label: `Start, ${formatDay(from)}`, value: format(opening) }, { label: 'Money in', value: format(moneyIn) }, { label: 'Money out', value: format(moneyOut) }]}
            />
            <div>
              <ReportTable
                title="Every movement" hint="Bills and refunds are one line for each day. Open it to see them." rows={rows} keyOf={(row) => (isLine(row) ? String(items.indexOf(row)) : 'start')}
                columns={[
                  { title: 'Date', from: 'md', cell: ({ date }) => <span className="whitespace-nowrap">{formatDay(date)}</span> },
                  { title: 'Details', cell: (row) => (isLine(row) ? <Details line={row} /> : <><span className="font-medium">Start balance</span><p className="text-xs text-muted md:hidden">{formatDay(row.date)}</p></>) },
                  { title: 'Money in', number: true, from: 'md', cell: (row) => isLine(row) && orEmpty(row.moneyIn) },
                  { title: 'Money out', number: true, from: 'md', cell: (row) => isLine(row) && orEmpty(row.moneyOut) },
                  {
                    title: 'Balance', number: true, cell: (row) => (
                      <>
                        <span className={cn('font-medium', row.balance < 0 && 'text-danger')}>{format(row.balance)}</span>
                        {isLine(row) && <p className="text-xs text-muted md:hidden">{row.moneyIn ? `+ ${format(row.moneyIn)}` : `- ${format(row.moneyOut)}`}</p>}
                      </>
                    ),
                  },
                ]}
              />
              {total === 0 ? <p className="px-4 py-3 text-sm text-muted md:px-6">Nothing came in or went out on these days.</p> : <PageNav page={shown} pageSize={pageSize} total={total} count={items.length} onPage={(next) => change({ page: next > 1 ? String(next) : '' })} />}
            </div>
          </>
        );
      }}
    </AccountReportFrame>
  );
}

function Details({ line }: { line: StatementLine }) {
  const link = lineLink(line);
  const note = lineNote(line);
  return (
    <>
      <p className="flex flex-wrap items-center gap-x-2 font-medium break-words">{link ? <Link to={link} className="hover:underline">{lineText(line)}</Link> : lineText(line)}{line.isBack && <Badge size="sm">Reversed</Badge>}</p>
      <p className="text-xs break-words text-muted"><span className="md:hidden">{formatDay(line.date)}{note && ' · '}</span>{note}</p>
    </>
  );
}
