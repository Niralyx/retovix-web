import { Dropdown } from '@/components/ui/fields';
import { useMoney } from '@/features/onboarding';
import { formatQuantity } from '@/features/sales';
import { ReportFrame } from '../components/ReportFrame';
import { ReportAnswer, ReportTable } from '../components/ReportTable';
import { useReportFilter } from '../hooks/useReportFilter';
import { useItemReport } from '../hooks/useReports';
import type { ItemReport, ItemSort } from '../services/reports.service';
import { daysText } from '../utils/presets';

const SORTS: { value: ItemSort; label: string }[] = [{ value: 'amount', label: 'By amount' }, { value: 'quantity', label: 'By quantity' }];
const rowsOf = ({ items }: ItemReport) => [['Item', 'SKU', 'Quantity', 'Unit', 'Amount'], ...items.map(({ name, sku, quantity, unit, amount }) => [name, sku, quantity, unit, amount])];

/** What sells best. */
export function ItemReportPage() {
  const filter = useReportFilter();
  const sort: ItemSort = filter.params.get('sort') === 'quantity' ? 'quantity' : 'amount';
  const report = useItemReport(filter.query, sort);
  const { format } = useMoney();
  return (
    <ReportFrame
      title="Best-Selling Items" fileName="items" filter={filter} report={report} isEmpty={({ total }) => total === 0} rows={rowsOf}
      extra={<Dropdown label="Order" hideLabel className="w-full sm:w-44" options={SORTS} value={sort} onChange={(value) => filter.change({ sort: value === 'quantity' ? value : '' })} />}
    >
      {({ items, total }, query) => {
        const [best] = items;
        const most = Math.max(...items.map(({ amount }) => amount));
        const quantityOf = ({ quantity, unit }: ItemReport['items'][number]) => `${formatQuantity(quantity)} ${unit}`.trim();
        return (
          <>
            {best && <ReportAnswer value={best.name} text={`Sold best ${daysText(query)}: ${sort === 'amount' ? format(best.amount) : quantityOf(best)}`} facts={[]} />}
            <ReportTable
              title="Items" hint={`${total > items.length ? `The first ${items.length} of ${total} items. ` : ''}After discounts and returns, with tax.`} rows={items} keyOf={({ variantId }) => variantId}
              columns={[
                {
                  title: 'Item',
                  cell: ({ name, sku, amount }) => (
                    <>
                      <span className="font-medium break-words">{name}</span>{sku && <p className="mt-0.5 text-xs break-all text-muted">{sku}</p>}
                      {/* How much of the best amount. Quantities have different units, so they get no bar. */}
                      {sort === 'amount' && amount > 0 && <span aria-hidden className="mt-2 block max-w-xl"><span className="block h-1.5 rounded-e-md bg-primary" style={{ width: `${(amount / most) * 100}%` }} /></span>}
                    </>
                  ),
                },
                { title: 'Quantity', number: true, cell: quantityOf },
                { title: 'Amount', number: true, cell: ({ amount }) => <span className="font-medium">{format(amount)}</span> },
              ]}
            />
          </>
        );
      }}
    </ReportFrame>
  );
}
