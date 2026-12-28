import { History } from 'lucide-react';
import type { ReactNode } from 'react';
import { generatePath, Link, useParams, useSearchParams } from 'react-router-dom';
import { PageBar } from '@/components/layout/page';
import { PageNav } from '@/components/shared/pagination';
import { AsyncView, EmptyState, NoResults } from '@/components/shared/states';
import { DateRangePicker, Dropdown } from '@/components/ui/fields';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { presetsOf } from '@/features/reports/utils/presets';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { formatIso, formatMoment, isValidIso } from '@/utils/date';
import { reasonOf } from '../data/reasons';
import { useStockHistory } from '../hooks/useStock';
import type { StockHistory, StockMove } from '../services/stock.service';

const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';
const link = 'rounded-md text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

const TITLES = { sale: ['Sold', 'Bill cancelled'], return: ['Returned', 'Returned'], adjustment: ['Adjusted', 'Adjustment undone'], import: ['Opening stock imported', 'Import undone'] } as const;
/** "Damaged" says more than "Adjusted". */
const titleOf = ({ source, undone, reason }: StockMove) => (source === 'adjustment' && !undone && reasonOf(reason)?.label) || TITLES[source][undone ? 1 : 0];

/** Every time the stock of one item changed, and who did it. */
export function StockHistoryPage() {
  const { itemId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const [from, to, branchId, variantId] = [params.get('from'), params.get('to'), params.get('store'), params.get('variant')];
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const days = isValidIso(from) && isValidIso(to) ? { from, to } : undefined;
  const history = useStockHistory(itemId, { page, ...days, ...(branchId && { branchId }), ...(variantId && { variantId }) });
  const change = (changes: Record<string, string>) => setParams((old) => {
    const next = new URLSearchParams(old);
    for (const [key, value] of Object.entries({ page: '', ...changes })) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return next;
  }, { replace: true });
  const { data } = history;
  const filtered = Boolean(days ?? branchId ?? variantId);
  return (
    <div className="@container flex min-h-full flex-col bg-surface">
      <title>{`Stock History · ${appConfig.name}`}</title>
      <PageBar title={data ? `Stock History of ${data.name}` : 'Stock History'} backTo={{ to: `${ROUTES.items}?item=${encodeURIComponent(itemId)}`, label: 'Back to the item' }} />
      <AsyncView data={data} isLoading={history.isLoading} error={history.error && getErrorMessage(history.error)} onRetry={() => void history.refetch()}>
        {(ready) => (
          <>
            <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
              <p className="me-auto text-sm text-muted max-md:w-full">In stock now <span className="ms-1 text-lg font-semibold text-foreground tabular-nums">{ready.onHand} {ready.unit}</span></p>
              <DateRangePicker
                label="Days" hideLabel placeholder="Any day" className="w-full sm:w-72" clearable max={ready.today} presets={presetsOf(ready.today)} value={{ start: days?.from ?? null, end: days?.to ?? null }}
                onChange={({ start, end }) => change({ from: start ?? '', to: end ?? '' })}
              />
              {ready.stores.length > 1 && <Choice label="Store" every="Every store" value={branchId} choices={ready.stores} onChange={(store) => change({ store })} />}
              {ready.variants.length > 0 && <Choice label="Variant" every="Every variant" value={variantId} choices={ready.variants} onChange={(variant) => change({ variant })} />}
            </div>
            {ready.total === 0 ? (
              <div className="p-4 md:p-6">
                {filtered ? <NoResults onClear={() => change({ from: '', to: '', store: '', variant: '' })} /> : <EmptyState icon={History} title="No changes yet" description="Every bill, return and adjustment of this item is listed here." />}
              </div>
            ) : (
              <>
                <Moves history={ready} stale={history.isPlaceholderData} />
                <PageNav page={page} pageSize={ready.pageSize} total={ready.total} count={ready.items.length} onPage={(next) => change({ page: next > 1 ? String(next) : '' })} />
              </>
            )}
          </>
        )}
      </AsyncView>
    </div>
  );
}

function Choice({ label, every, value, choices, onChange }: { label: string; every: string; value: string | null; choices: { id: string; name: string }[]; onChange: (id: string) => void }) {
  return <Dropdown label={label} hideLabel placeholder={every} className="w-full sm:w-48" value={value ?? ''} options={[{ value: '', label: every }, ...choices.map(({ id, name }) => ({ value: id, label: name }))]} onChange={(id) => onChange(id ?? '')} />;
}

function Moves({ history: { items, stores, variants }, stale }: { history: StockHistory; stale: boolean }) {
  const { can } = usePermission();
  /** The bill, return, adjustment or import, for people who may open it. */
  const source = ({ source: kind, refId, number }: StockMove): ReactNode => {
    const to = kind === 'sale' ? can('sale.view') && generatePath(ROUTES.invoice, { saleId: refId })
      : kind === 'return' ? can('sale.view') && generatePath(ROUTES.return, { returnId: refId })
        : kind === 'adjustment' ? can('cost.view') && generatePath(ROUTES.adjustment, { adjustmentId: refId })
          : can('stock.manage') && generatePath(ROUTES.openingStockImport, { importId: refId });
    return to && number ? <Link to={to} className={link}>{number}</Link> : number;
  };
  const place = ({ variant, store }: StockMove) => [variants.length > 0 && variant, stores.length > 1 && store].filter(Boolean).join(' · ');
  const placed = variants.length > 0 || stores.length > 1;
  return (
    <table aria-busy={stale} className={cn('w-full text-sm', stale && 'opacity-60')}>
      <thead className="border-b border-line text-xs text-muted">
        <tr>
          <th scope="col" className={`${cell} ps-4 md:ps-6`}>What happened</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Date</th>
          {placed && <th scope="col" className={`${cell} hidden @4xl:table-cell`}>Where</th>}<th scope="col" className={`${cell} hidden @2xl:table-cell`}>By</th>
          <th scope="col" className={amount}>Change</th><th scope="col" className={`${amount} pe-4 md:pe-6`}>Left</th>
        </tr>
      </thead>
      <tbody>
        {items.map((move) => {
          const { id, at, forDate, by, change, after, reason, source: kind } = move;
          const when = <>{formatMoment(at)}{forDate && <span className="block text-xs text-muted">for {formatIso(forDate, 'en-GB', { dateStyle: 'medium' })}</span>}</>;
          return (
            <tr key={id} className="border-b border-line">
              <td className={`${cell} ps-4 md:ps-6`}>
                <p className="font-medium">{titleOf(move)}</p><p className="mt-0.5 text-xs break-words">{source(move)}</p>
                {reason && kind !== 'adjustment' && <p className="mt-0.5 text-xs break-words text-muted">{reason}</p>}
                <div className="mt-0.5 text-xs text-muted @2xl:hidden">{when}{by && <p>{by}</p>}</div>
                {placed && <p className="mt-0.5 text-xs break-words text-muted @4xl:hidden">{place(move)}</p>}
              </td>
              <td className={`${cell} hidden @2xl:table-cell`}>{when}</td>
              {placed && <td className={`${cell} hidden break-words @4xl:table-cell`}>{place(move)}</td>}
              <td className={`${cell} hidden break-words @2xl:table-cell`}>{by}</td>
              <td className={`${amount} font-medium`}>{change > 0 && '+'}{change}</td><td className={`${amount} pe-4 md:pe-6`}>{after}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
