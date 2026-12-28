import type { ReactNode } from 'react';
import { nameOf } from '@/features/accounts/components/account-kinds';
import { useMoney } from '@/features/onboarding';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { formatDay } from '@/features/organization/utils/format';
import { daysText } from '@/features/reports/utils/presets';
import type { CashFlow, Days, Statement } from '../services/account-reports.service';
import { flowText, lineNote, lineText } from '../utils/report-text';

const cell = 'border-b border-line py-1.5 pe-3 text-start align-top';
const amount = 'border-b border-line py-1.5 ps-3 text-end align-top tabular-nums whitespace-nowrap';

export function Paper({ title, days, children }: { title: string; days: Days; children: ReactNode }) {
  const shop = useCurrentOrganization()?.name;
  return (
    <article aria-label={title} className="flex flex-col gap-4 p-6 text-xs text-foreground">
      <header><p className="text-base font-semibold">{shop}</p><p>{title} {daysText(days)}</p></header>
      {children}
    </article>
  );
}

/** Texts at the left, numbers at the right. */
export function PaperTable({ head, rows, texts = 1 }: { head: string[]; rows: { key: string; cells: ReactNode[]; strong?: boolean }[]; texts?: number }) {
  const look = (i: number) => (i < texts ? cell : amount);
  return (
    <table className="w-full">
      <thead><tr>{head.map((title, i) => <th key={title} className={look(i)}>{title}</th>)}</tr></thead>
      <tbody>{rows.map(({ key, cells, strong }) => <tr key={key} className={strong ? 'break-inside-avoid font-semibold' : 'break-inside-avoid'}>{cells.map((one, i) => <td key={head[i]} className={look(i)}>{one}</td>)}</tr>)}</tbody>
    </table>
  );
}

export function StatementPaper({ statement }: { statement: Statement }) {
  const { account, from, to, opening, moneyIn, moneyOut, closing, items } = statement;
  const { format } = useMoney();
  const orEmpty = (value: number) => (value ? format(value) : '');
  return (
    <Paper title={`Statement of ${nameOf(account)}`} days={statement}>
      <PaperTable
        head={['Date', 'Details', 'Money in', 'Money out', 'Balance']} texts={2}
        rows={[
          { key: 'start', strong: true, cells: [formatDay(from), 'Start balance', '', '', format(opening)] },
          ...items.map((line, i) => ({ key: String(i), cells: [formatDay(line.date), <>{line.isBack && 'Reversed: '}{lineText(line)}<p className="text-muted">{lineNote(line)}</p></>, orEmpty(line.moneyIn), orEmpty(line.moneyOut), format(line.balance)] })),
          { key: 'end', strong: true, cells: [formatDay(to), 'End balance', format(moneyIn), format(moneyOut), format(closing)] },
        ]}
      />
    </Paper>
  );
}

export function CashFlowPaper({ flow }: { flow: CashFlow }) {
  const { opening, moneyIn, moneyOut, closing, comesFrom, goesTo, accounts, days } = flow;
  const { format } = useMoney();
  return (
    <Paper title="Cash flow" days={flow}>
      <PaperTable
        head={['All accounts', 'Amount']}
        rows={[
          { key: 'start', strong: true, cells: ['Start balance', format(opening)] }, ...comesFrom.map((line, i) => ({ key: `in${i}`, cells: [flowText(line, 'in'), format(line.amount)] })), { key: 'in', strong: true, cells: ['Money in', format(moneyIn)] },
          ...goesTo.map((line, i) => ({ key: `out${i}`, cells: [flowText(line, 'out'), format(line.amount)] })), { key: 'out', strong: true, cells: ['Money out', format(moneyOut)] }, { key: 'end', strong: true, cells: ['End balance', format(closing)] },
        ]}
      />
      <PaperTable head={['Account', 'Start balance', 'Money in', 'Money out', 'Between accounts', 'End balance']} rows={accounts.map((one) => ({ key: one.id, cells: [nameOf(one), ...[one.opening, one.moneyIn, one.moneyOut, one.moved, one.closing].map(format)] }))} />
      {days.length > 0 && <PaperTable head={['Day', 'Money in', 'Money out', 'Balance']} rows={days.map((one) => ({ key: one.date, cells: [formatDay(one.date), ...[one.moneyIn, one.moneyOut, one.closing].map(format)] }))} />}
    </Paper>
  );
}
