import { useMoney } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import { ReportFrame } from '../components/ReportFrame';
import { ReportAnswer, ReportTable } from '../components/ReportTable';
import { useReportFilter } from '../hooks/useReportFilter';
import { useCashierReport } from '../hooks/useReports';
import type { CashierReport, CashierSum } from '../services/reports.service';
import { daysText } from '../utils/presets';

const cells = ({ bills, sales, returns, net, discounts, cancelledBills, cancelledAmount }: CashierSum) => [bills, sales, returns, net, discounts, cancelledBills, cancelledAmount];
const nameOf = ({ name }: { name: string }) => name || 'No name';
const rowsOf = ({ totals, cashiers, registers }: CashierReport) => [
  ['Cashier', 'Bills', 'Sales', 'Returns', 'Sales after returns', 'Discounts', 'Cancelled bills', 'Cancelled amount'], ...cashiers.map((one) => [nameOf(one), ...cells(one)]), ['Total', ...cells(totals)], [],
  ['Register', 'Store', 'Closings', 'Too much', 'Missing'], ...registers.map(({ register, store, closings, over, short }) => [register, store, closings, over, short]),
];

/** Who billed how much, and whether the cash was right. */
export function CashierReportPage() {
  const filter = useReportFilter();
  const report = useCashierReport(filter.query);
  const { format } = useMoney();
  const cancelled = ({ cancelledBills, cancelledAmount }: CashierSum) => (cancelledBills ? `${cancelledBills} · ${format(cancelledAmount)}` : '0');
  return (
    <ReportFrame
      title="Sales by Cashier" fileName="cashiers" filter={filter} report={report} rows={rowsOf} emptyTitle="No bills or closings on these days"
      isEmpty={({ cashiers, registers }) => cashiers.length === 0 && registers.length === 0}
    >
      {({ totals, cashiers, registers }, query) => {
        const missing = registers.reduce((sum, { short }) => sum + short, 0);
        return (
          <>
            <ReportAnswer
              value={format(totals.net)} text={`${totals.bills === 1 ? '1 bill' : `${totals.bills} bills`} by ${cashiers.length === 1 ? '1 person' : `${cashiers.length} people`} ${daysText(query)}`}
              facts={[{ label: 'Discounts', value: format(totals.discounts) }, { label: 'Cancelled bills', value: cancelled(totals) }, { label: 'Missing at closings', value: format(missing) }]}
            />
            {cashiers.length > 0 && (
              <ReportTable
                title="Cashiers" hint="With tax. A return counts for the person who paid it back." rows={cashiers} keyOf={({ id }) => id}
                columns={[
                  { title: 'Cashier', cell: (one) => <span className="font-medium break-words">{nameOf(one)}</span> },
                  { title: 'Bills', number: true, cell: ({ bills }) => bills },
                  { title: 'Sales', number: true, from: 'lg', cell: ({ sales }) => format(sales) },
                  { title: 'Returns', number: true, from: 'lg', cell: ({ returns }) => format(returns) },
                  { title: 'Discounts', number: true, from: 'md', cell: ({ discounts }) => format(discounts) },
                  { title: 'Cancelled', number: true, from: 'md', cell: cancelled },
                  { title: 'Sales after returns', number: true, cell: ({ net }) => <span className="font-medium">{format(net)}</span> },
                ]}
                total={['Total', totals.bills, format(totals.sales), format(totals.returns), format(totals.discounts), cancelled(totals), format(totals.net)]}
              />
            )}
            {registers.length > 0 && (
              <ReportTable
                title="Cash at closings" hint="Counted cash compared with what should have been there." rows={registers} keyOf={({ registerId }) => registerId}
                columns={[
                  { title: 'Register', cell: ({ register, store }) => <><span className="break-words">{register}</span><p className="mt-0.5 text-xs break-words text-muted">{store}</p></> },
                  { title: 'Closings', number: true, from: 'md', cell: ({ closings }) => closings },
                  { title: 'Too much', number: true, cell: ({ over }) => format(over) },
                  { title: 'Missing', number: true, cell: ({ short }) => <span className={cn(short > 0 && 'text-danger')}>{format(short)}</span> },
                ]}
              />
            )}
          </>
        );
      }}
    </ReportFrame>
  );
}
