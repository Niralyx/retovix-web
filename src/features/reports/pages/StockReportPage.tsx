import { useMoney } from '@/features/onboarding';
import { formatDay } from '@/features/organization/utils/format';
import { formatQuantity } from '@/features/sales';
import { ReportFrame } from '../components/ReportFrame';
import { ReportAnswer, ReportTable } from '../components/ReportTable';
import { useReportFilter } from '../hooks/useReportFilter';
import { useStockReport } from '../hooks/useReports';
import type { StockPart, StockReport } from '../services/reports.service';

const categoryOf = ({ name }: StockPart) => name || 'No category';
const rowsOf = ({ value, stores, categories, items }: StockReport) => [
  ['Item', 'SKU', 'Quantity', 'Unit', 'Average cost', 'Value'], ...items.map(({ name, sku, quantity, unit, unitCost, value: worth }) => [name, sku, quantity, unit, unitCost, worth]), ['Total', '', '', '', '', value], [],
  ['Category', 'Items', 'Value'], ...categories.map((one) => [categoryOf(one), one.items, one.value]), [], ['Store', 'Items', 'Value'], ...stores.map((one) => [one.name, one.items, one.value]),
];

/** What the goods in stock cost the shop, on one day. */
export function StockReportPage() {
  const filter = useReportFilter();
  const report = useStockReport(filter.query && filter.day ? { date: filter.day, branchId: filter.query.branchId } : null);
  const { format } = useMoney();
  const parts = (title: string, rows: StockPart[], nameOf: (part: StockPart) => string) => (
    <ReportTable
      title={title} rows={rows} keyOf={nameOf}
      columns={[{ title: 'Name', cell: (one) => <span className="break-words">{nameOf(one)}</span> }, { title: 'Items', number: true, cell: ({ items }) => items }, { title: 'Value', number: true, cell: ({ value }) => <span className="font-medium">{format(value)}</span> }]}
    />
  );
  return (
    <ReportFrame title="Stock Value" fileName="stock-value" filter={filter} oneDay report={report} rows={rowsOf} isEmpty={({ total }) => total === 0} emptyTitle="No stock on this day">
      {({ value, stores, categories, items, total, withoutCost }) => (
        <>
          <ReportAnswer value={format(value)} text={`Your stock at cost${filter.day ? ` on ${formatDay(filter.day)}` : ''}`} facts={[{ label: 'Items in stock', value: String(total) }, ...(withoutCost ? [{ label: 'Without a cost price', value: String(withoutCost) }] : [])]} />
          <div className="grid items-start gap-8 lg:grid-cols-2">
            {parts('By category', categories, categoryOf)}
            {stores.length > 1 && parts('By store', stores, ({ name }) => name)}
          </div>
          <ReportTable
            title="Items" rows={items} keyOf={({ variantId }) => variantId}
            hint={[total > items.length && `The first ${items.length} of ${total} items.`, 'Highest value first.', withoutCost > 0 && 'Items without a cost price count as 0.'].filter(Boolean).join(' ')}
            columns={[
              { title: 'Item', cell: ({ name, sku }) => <><span className="font-medium break-words">{name}</span>{sku && <p className="mt-0.5 text-xs break-all text-muted">{sku}</p>}</> },
              { title: 'Quantity', number: true, cell: ({ quantity, unit }) => `${formatQuantity(quantity)} ${unit}`.trim() },
              { title: 'Average cost', number: true, from: 'md', cell: ({ unitCost }) => format(unitCost) },
              { title: 'Value', number: true, cell: ({ value: worth }) => <span className="font-medium">{format(worth)}</span> },
            ]}
          />
        </>
      )}
    </ReportFrame>
  );
}
