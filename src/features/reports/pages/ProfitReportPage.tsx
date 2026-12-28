import { useMoney } from '@/features/onboarding';
import { formatDay } from '@/features/organization/utils/format';
import { cn } from '@/lib/cn';
import { ReportFrame } from '../components/ReportFrame';
import { ReportAnswer, ReportTable, type ReportColumn } from '../components/ReportTable';
import { useReportFilter } from '../hooks/useReportFilter';
import { useProfitReport } from '../hooks/useReports';
import type { ProfitReport, ProfitSum } from '../services/reports.service';
import { daysText } from '../utils/presets';

const HEADINGS = ['Sales', 'Cost', 'Profit'];
const cells = ({ sales, cost, profit }: ProfitSum) => [sales, cost, profit];
/** From the sales down to what is left. */
const stepsOf = ({ sales, cost, grossProfit, lostGoods, expenses, income }: ProfitReport['totals']) => [
  { text: 'Sales', hint: 'Without tax, after discounts and returns', amount: sales },
  { text: 'Cost of the sold goods', hint: 'Cost price at the time of the sale', amount: -cost },
  { text: 'Profit on sales', hint: sales > 0 ? `${((grossProfit / sales) * 100).toFixed(1)}% of the sales` : '', amount: grossProfit, isSum: true },
  { text: 'Lost goods', hint: 'Damaged, expired, lost or used in the shop', amount: -lostGoods },
  { text: 'Expenses', hint: 'Approved, without buying goods and paying GST', amount: -expenses },
  { text: 'Other income', hint: 'Approved, not from bills', amount: income },
];
const nameOfResult = ({ result }: ProfitReport['totals']) => (result < 0 ? 'Loss' : 'Profit');
const rowsOf = ({ totals, items, days }: ProfitReport) => [
  ['Profit', 'Amount'], ...stepsOf(totals).map(({ text, amount }) => [text, amount || 0]), [nameOfResult(totals), totals.result], [],
  ['Item', 'SKU', ...HEADINGS], ...items.map((item) => [item.name, item.sku, ...cells(item)]), [],
  ['Date', ...HEADINGS], ...days.map((day) => [day.date, ...cells(day)]),
];

/** What is left of the sales after goods and expenses. */
export function ProfitReportPage() {
  const filter = useReportFilter();
  const report = useProfitReport(filter.query);
  const { format } = useMoney();
  const profit = (amount: number) => <span className={cn('font-medium whitespace-nowrap', amount < 0 && 'text-danger')}>{format(amount)}</span>;
  const sums = <T extends ProfitSum>(): ReportColumn<T>[] => [
    { title: 'Sales', number: true, from: 'md', cell: ({ sales }) => format(sales) }, { title: 'Cost', number: true, from: 'md', cell: ({ cost }) => format(cost) }, { title: 'Profit', number: true, cell: (row) => profit(row.profit) },
  ];
  return (
    <ReportFrame
      title="Profit" fileName="profit" filter={filter} report={report} rows={rowsOf} emptyTitle="Nothing sold or spent on these days"
      isEmpty={({ totals, days }) => days.length === 0 && !totals.lostGoods && !totals.expenses && !totals.income}
    >
      {({ totals, items, total, withoutCost, days }, query) => (
        <>
          <ReportAnswer
            value={format(totals.result)} text={`${nameOfResult(totals)} ${daysText(query)}`}
            facts={[{ label: 'Sales without tax', value: format(totals.sales) }, { label: 'Profit on sales', value: format(totals.grossProfit) }, { label: 'Expenses', value: format(totals.expenses) }]}
          />
          <ReportTable
            title="How it is worked out" rows={stepsOf(totals)} keyOf={({ text }) => text} total={[nameOfResult(totals), profit(totals.result)]}
            columns={[
              { title: 'Name', cell: ({ text, hint, isSum }) => <><p className={cn(isSum && 'font-semibold')}>{text}</p>{hint && <p className="text-xs text-muted">{hint}</p>}</> },
              { title: 'Amount', number: true, cell: ({ amount, isSum }) => <span className={cn('whitespace-nowrap', isSum && 'font-semibold')}>{format(amount || 0)}</span> },
            ]}
          />
          {items.length > 0 && (
            <ReportTable
              title="Profit by item" rows={items} keyOf={({ variantId }) => variantId}
              hint={[
                total > items.length && `The first ${items.length} of ${total} items.`, 'Without tax, before lost goods and expenses.',
                withoutCost > 0 && `${withoutCost === 1 ? '1 item was' : `${withoutCost} items were`} sold without a cost price, so the profit looks too high.`,
              ].filter(Boolean).join(' ')}
              columns={[{ title: 'Item', cell: ({ name, sku }) => <><span className="font-medium break-words">{name}</span>{sku && <p className="mt-0.5 text-xs break-all text-muted">{sku}</p>}</> }, ...sums<ProfitReport['items'][number]>()]}
            />
          )}
          {days.length > 0 && (
            <ReportTable
              title="Profit by day" hint="Without tax, before lost goods and expenses." rows={days} keyOf={({ date }) => date}
              columns={[{ title: 'Date', cell: ({ date }) => formatDay(date) }, ...sums<ProfitReport['days'][number]>()]} total={['Total', format(totals.sales), format(totals.cost), profit(totals.grossProfit)]}
            />
          )}
        </>
      )}
    </ReportFrame>
  );
}
