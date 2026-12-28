import { useMoney } from '@/features/onboarding';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { formatDay } from '@/features/organization/utils/format';
import { daysText } from '@/features/reports/utils/presets';
import type { Transfer, TransferFilter } from '../services/money-transfers.service';
import { KINDS, placeOf } from '../utils/transfer-text';

const cell = 'border-b border-line py-1.5 pe-3 text-start align-top';
const amount = 'border-b border-line py-1.5 text-end align-top tabular-nums whitespace-nowrap';

/** The list on A4 paper, or as a PDF file. */
export function TransferPaper({ transfers, filter: { from, to } }: { transfers: Transfer[]; filter: TransferFilter }) {
  const { format } = useMoney();
  const shop = useCurrentOrganization()?.name;
  return (
    <article aria-label="Money transfers" className="p-6 text-xs text-foreground">
      <header className="pb-4">
        <p className="text-base font-semibold">{shop}</p>
        <p>Money transfers{from && to && ` ${daysText({ from, to })}`}</p>
      </header>
      <table className="w-full">
        <thead><tr><th className={cell}>Number</th><th className={cell}>Date</th><th className={cell}>Kind</th><th className={cell}>From</th><th className={cell}>To</th><th className={cell}>Description</th><th className={amount}>Amount</th></tr></thead>
        <tbody>
          {transfers.map((one) => (
            <tr key={one.id} className="break-inside-avoid">
              <td className={`${cell} whitespace-nowrap`}>{one.number}</td><td className={`${cell} whitespace-nowrap`}>{formatDay(one.date)}</td><td className={cell}>{KINDS[one.kind]}</td><td className={cell}>{placeOf(one, 'from')}</td><td className={cell}>{placeOf(one, 'to')}</td>
              <td className={cell}>{one.reversal && <p>Reversed: {one.reversal.reason}</p>}{one.note}</td><td className={amount}>{format(one.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
