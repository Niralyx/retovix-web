import { appConfig } from '@/config/app.config';
import { useMoney } from '@/features/onboarding';
import { METHOD_LABELS } from '@/features/sales';
import { formatIso } from '@/utils/date';
import { DayChart } from '../components/DayChart';
import { ReportFrame } from '../components/ReportFrame';
import { ReportAnswer, ReportTable } from '../components/ReportTable';
import { useReportFilter } from '../hooks/useReportFilter';
import { useSalesReport } from '../hooks/useReports';
import type { SalesReport } from '../services/reports.service';
import { daysText } from '../utils/presets';

const DAY_HEADINGS = ['Date', 'Bills', 'Sales', 'Returns', 'Sales after returns', 'Tax'];
const PAYMENT_HEADINGS = ['Paid by', 'Received', 'Paid back', 'Net'];
const dayOf = (date: string) => formatIso(date, appConfig.locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

const rowsOf = ({ totals, days, payments }: SalesReport) => {
  const cells = ({ bills, sales, returns, net, tax }: SalesReport['totals']) => [bills, sales, returns, net, tax];
  return [
    DAY_HEADINGS, ...days.map((day) => [day.date, ...cells(day)]), ['Total', ...cells(totals)], [],
    PAYMENT_HEADINGS, ...payments.map(({ method, received, refunded, net }) => [METHOD_LABELS[method], received, refunded, net]),
  ];
};

/** What was sold each day, and how it was paid. */
export function SalesReportPage() {
  const filter = useReportFilter();
  const report = useSalesReport(filter.query);
  const { format } = useMoney();
  return (
    <ReportFrame title="Sales Report" fileName="sales" filter={filter} report={report} isEmpty={({ days }) => days.length === 0} rows={rowsOf}>
      {({ totals, days, payments }, query) => (
        <>
          <ReportAnswer
            value={format(totals.net)} text={`${totals.bills === 1 ? '1 bill' : `${totals.bills} bills`} ${daysText(query)}`}
            facts={[...(totals.returns ? [{ label: 'Before returns', value: format(totals.sales) }, { label: 'Returned', value: format(totals.returns) }] : []), { label: 'Tax in it', value: format(totals.tax) }]}
          />
          <DayChart days={days} from={query.from} to={query.to} />
          <ReportTable
            title="Payments" hint="Money received for bills, minus what was paid back for returns." rows={payments} keyOf={({ method }) => method}
            columns={[
              { title: 'Paid by', cell: ({ method }) => METHOD_LABELS[method] },
              { title: 'Received', number: true, from: 'md', cell: ({ received }) => format(received) },
              { title: 'Paid back', number: true, from: 'md', cell: ({ refunded }) => format(refunded) },
              { title: 'Net', number: true, cell: ({ net }) => <span className="font-medium">{format(net)}</span> },
            ]}
          />
          <ReportTable
            title="Sales by day" hint="With tax, without cancelled bills. A return counts on the day the goods came back." rows={days} keyOf={({ date }) => date}
            columns={[
              { title: 'Date', cell: ({ date }) => dayOf(date) },
              { title: 'Bills', number: true, cell: ({ bills }) => bills },
              { title: 'Sales', number: true, from: 'md', cell: ({ sales }) => format(sales) },
              { title: 'Returns', number: true, from: 'md', cell: ({ returns }) => format(returns) },
              { title: 'Tax', number: true, from: 'lg', cell: ({ tax }) => format(tax) },
              { title: 'Sales after returns', number: true, cell: ({ net }) => <span className="font-medium">{format(net)}</span> },
            ]}
            total={['Total', totals.bills, format(totals.sales), format(totals.returns), format(totals.tax), format(totals.net)]}
          />
        </>
      )}
    </ReportFrame>
  );
}
