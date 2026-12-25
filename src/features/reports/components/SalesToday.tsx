import { Link } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { CardSkeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { useMoney } from '@/features/onboarding';
import { getErrorMessage } from '@/services/api-error';
import { startOfMonth } from '@/utils/date';
import { useReportOptions, useSalesReport } from '../hooks/useReports';
import { ReportSums } from './ReportTable';

/** The figures of the sales report for today and this month, all stores together. */
export function SalesToday() {
  const options = useReportOptions();
  const today = options.data?.today;
  const day = useSalesReport(today ? { from: today, to: today, branchId: undefined } : null);
  const month = useSalesReport(today ? { from: startOfMonth(today), to: today, branchId: undefined } : null);
  const { format } = useMoney();
  const error = options.error ?? day.error ?? month.error;
  const retry = () => void (options.error ? options.refetch() : Promise.all([day.refetch(), month.refetch()]));
  return (
    <section aria-labelledby="sales-today" className="rounded-md border border-line bg-surface py-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-3 md:px-6">
        <h2 id="sales-today" className="text-base font-semibold">Your sales</h2>
        <Link to={ROUTES.salesReport} className="rounded-md text-sm text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">Open the sales report</Link>
      </div>
      <AsyncView data={day.data && month.data && { day: day.data.totals, month: month.data.totals }} isLoading={!error && !(day.data && month.data)} error={error && getErrorMessage(error)} onRetry={retry} loader={<CardSkeleton />}>
        {(sums) => (
          <ReportSums
            sums={[
              { label: 'Today, after returns', value: format(sums.day.net) }, { label: 'Bills today', value: String(sums.day.bills) },
              { label: 'This month, after returns', value: format(sums.month.net) }, { label: 'Bills this month', value: String(sums.month.bills) },
            ]}
          />
        )}
      </AsyncView>
    </section>
  );
}
