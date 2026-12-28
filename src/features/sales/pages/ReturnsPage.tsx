import { Undo2 } from 'lucide-react';
import { generatePath, Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { rowLink, SplitView } from '@/components/layout/split';
import { PageNav } from '@/components/shared/pagination';
import { AsyncView, EmptyState, NoResults } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/fields';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { useMoney } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { ReturnDetails } from '../components/ReturnDetails';
import { SaleFilters } from '../components/SaleFilters';
import { useSaleFilter } from '../hooks/useSaleFilter';
import { useSaleReturns } from '../hooks/useSales';
import { METHOD_LABELS } from '../utils/sales-text';

const link = 'relative rounded-md text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** Every credit note, newest first, and the open one beside them. A return starts from its bill. */
export function ReturnsPage() {
  const navigate = useNavigate();
  const { returnId } = useParams();
  const address = useLocation().search;
  const filter = useSaleFilter();
  const { query, change, count, clearAll, cleared } = filter;
  const { search, page } = query;
  const returns = useSaleReturns(query);
  const { format } = useMoney();
  const start = <Button onClick={() => void navigate(ROUTES.invoices)}>Find the bill</Button>;
  return (
    <SplitView details={returnId && <ReturnDetails key={returnId} returnId={returnId} onClose={() => void navigate({ pathname: ROUTES.returns, search: address })} />}>
      {!returnId && <title>{`Returns · ${appConfig.name}`}</title>}
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="text-lg font-semibold">Returns</h1>
        <SearchInput label="Search returns" hideLabel placeholder="Return or bill number" maxLength={30} className="w-full max-md:order-3 md:ms-auto md:w-72" key={cleared} defaultValue={cleared ? '' : search} onSearch={(text) => { if (text.trim() !== search) change({ search: text.trim() }); }} />
        <Button className="max-md:ms-auto" onClick={() => void navigate(ROUTES.invoices)}>New Return</Button>
      </header>
      <SaleFilters filter={filter} paidLabel="Paid back by" />
      <AsyncView
        data={returns.data} isLoading={returns.isLoading} error={returns.error && getErrorMessage(returns.error)} onRetry={() => void returns.refetch()} isEmpty={({ total }) => total === 0}
        empty={<div className="p-4 md:p-6">{search || count ? <NoResults onClear={clearAll} /> : <EmptyState icon={Undo2} title="No returns yet" description="Open the bill of the customer and choose Return." action={start} />}</div>}
      >
        {({ items, total, pageSize }) => (
          <>
            <table aria-busy={returns.isPlaceholderData} className={cn('w-full text-sm', returns.isPlaceholderData && 'opacity-60')}>
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th scope="col" className={`${cell} ps-4 md:ps-6`}>Return number</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Date</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Bill</th>
                  <th scope="col" className={`${cell} hidden @4xl:table-cell`}>Reason</th><th scope="col" className={`${cell} hidden @4xl:table-cell`}>Paid back by</th><th scope="col" className={`${amount} pe-4 md:pe-6`}>Refund</th>
                </tr>
              </thead>
              <tbody>
                {items.map(({ id, number, saleId, saleNumber, returnedAt, reason, cashier, method, total: sum }) => (
                  <tr key={id} className={cn('relative border-b border-line', id === returnId ? 'bg-primary-subtle' : 'hover:bg-page')}>
                    <td className={`${cell} ps-4 md:ps-6`}><Link to={{ pathname: generatePath(ROUTES.return, { returnId: id }), search: address }} aria-current={id === returnId ? 'true' : undefined} className={rowLink}>{number}</Link><p className="mt-0.5 text-xs text-muted @2xl:hidden">{formatMoment(returnedAt)}</p></td>
                    <td className={`${cell} hidden @2xl:table-cell`}>{formatMoment(returnedAt)}<p className="text-xs text-muted">{cashier}</p></td>
                    <td className={`${cell} hidden @2xl:table-cell`}><Link to={generatePath(ROUTES.invoice, { saleId })} className={link}>{saleNumber}</Link></td>
                    <td className={`${cell} hidden break-words @4xl:table-cell`}>{reason}</td><td className={`${cell} hidden @4xl:table-cell`}>{method && METHOD_LABELS[method]}</td><td className={`${amount} font-medium pe-4 md:pe-6`}>{format(sum)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PageNav page={page} pageSize={pageSize} total={total} count={items.length} onPage={(next) => change({ page: next > 1 ? String(next) : '' })} />
          </>
        )}
      </AsyncView>
    </SplitView>
  );
}
