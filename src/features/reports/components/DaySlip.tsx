import { Link } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { CardSkeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { useMoney } from '@/features/onboarding';
import { METHOD_LABELS } from '@/features/sales';
import { getErrorMessage } from '@/services/api-error';
import { formatIso, startOfMonth } from '@/utils/date';
import { useReportOptions, useSalesReport } from '../hooks/useReports';

const row = 'flex items-baseline justify-between gap-3';
const part = 'mt-4 flex flex-col gap-1.5 border-t border-dashed border-control-line pt-4';

/** Today and this month from the sales report, all stores together, as a till slip. */
export function DaySlip() {
  const options = useReportOptions();
  const today = options.data?.today;
  const day = useSalesReport(today ? { from: today, to: today, branchId: undefined } : null);
  const month = useSalesReport(today ? { from: startOfMonth(today), to: today, branchId: undefined } : null);
  const { format } = useMoney();
  const error = options.error ?? day.error ?? month.error;
  const retry = () => void (options.error ? options.refetch() : Promise.all([day.refetch(), month.refetch()]));
  const bills = (count: number) => (count === 1 ? '1 bill' : `${count} bills`);
  return (
    <section aria-labelledby="slip" className="receipt-edge bg-surface">
      <div className="px-5 pt-5 pb-6">
        <h2 id="slip" className="text-sm font-medium text-muted">Sales so far</h2>
        <AsyncView data={today && day.data && month.data ? { today, day: day.data, month: month.data.totals } : undefined} isLoading={!error && !(day.data && month.data)} error={error && getErrorMessage(error)} onRetry={retry} loader={<CardSkeleton />}>
          {({ today: date, day: { totals, payments }, month: { net, bills: count } }) => (
            <div className="text-sm tabular-nums">
              <p className="mt-1 text-4xl font-semibold tracking-tight break-words">{format(totals.net)}</p>
              <p className="mt-1 text-muted">{bills(totals.bills)} today{totals.returns > 0 && `, after ${format(totals.returns)} of returns`}</p>
              {payments.length > 0 && (
                <div className={part}>
                  {payments.map(({ method, net: paid }) => <p key={method} className={row}><span>{METHOD_LABELS[method]}</span><span>{format(paid)}</span></p>)}
                </div>
              )}
              <div className={part}>
                <p className={`${row} font-semibold`}><span>{formatIso(date, 'en-GB', { month: 'long' })}</span><span>{format(net)}</span></p>
                <p className={`${row} text-muted`}><span>{bills(count)}</span><Link to={ROUTES.salesReport} className="rounded-md text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-focus">Sales report</Link></p>
              </div>
            </div>
          )}
        </AsyncView>
      </div>
    </section>
  );
}
