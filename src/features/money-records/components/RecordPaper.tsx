import { useMoney } from '@/features/onboarding';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { formatDay } from '@/features/organization/utils/format';
import { daysText } from '@/features/reports/utils/presets';
import { useRecordKind } from '../hooks/useRecordKind';
import type { MoneyRecord, RecordFilter } from '../services/money-records.service';
import { accountOf, STATUSES } from '../utils/record-text';

const cell = 'border-b border-line py-1.5 pe-3 text-start align-top';
const amount = 'border-b border-line py-1.5 text-end align-top tabular-nums whitespace-nowrap';

/** The list on A4 paper, or as a PDF file. */
export function RecordPaper({ records, filter: { from, to } }: { records: MoneyRecord[]; filter: RecordFilter }) {
  const { many, account } = useRecordKind();
  const { format } = useMoney();
  const shop = useCurrentOrganization()?.name;
  const sum = (status: MoneyRecord['status']) => records.reduce((total, one) => (one.status === status ? total + one.amount : total), 0);
  return (
    <article aria-label={many} className="p-6 text-xs text-foreground">
      <header className="pb-4">
        <p className="text-base font-semibold">{shop}</p>
        <p>{many}{from && to && ` ${daysText({ from, to })}`}</p>
      </header>
      <table className="w-full">
        <thead><tr><th className={cell}>Number</th><th className={cell}>Date</th><th className={cell}>Name</th><th className={cell}>Category</th><th className={cell}>{account}</th><th className={cell}>Status</th><th className={amount}>Amount</th></tr></thead>
        <tbody>
          {records.map((one) => (
            <tr key={one.id} className="break-inside-avoid">
              <td className={`${cell} whitespace-nowrap`}>{one.number}</td><td className={`${cell} whitespace-nowrap`}>{formatDay(one.date)}</td><td className={cell}>{one.name}{one.note && <p className="text-muted">{one.note}</p>}</td>
              <td className={cell}>{one.category}</td><td className={cell}>{accountOf(one)}</td><td className={cell}>{STATUSES[one.status].label}</td><td className={amount}>{format(one.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="pt-3 text-end text-sm font-semibold tabular-nums">Approved: {format(sum('approved'))}</p>
      {sum('pending') > 0 && <p className="text-end tabular-nums">Pending: {format(sum('pending'))}</p>}
    </article>
  );
}
