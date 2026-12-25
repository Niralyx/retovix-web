import { Undo2 } from 'lucide-react';
import { generatePath, Link, useNavigate, useSearchParams } from 'react-router-dom';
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
import { useSaleReturns } from '../hooks/useSales';
import { METHOD_LABELS } from '../utils/sales-text';

const link = 'rounded-md text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** Every credit note, newest first. A return starts from its bill. */
export function ReturnsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const returns = useSaleReturns({ search, page });
  const { format } = useMoney();
  const show = (text: string, next: number) => setParams({ ...(text && { search: text }), ...(next > 1 && { page: String(next) }) }, { replace: true });
  const start = <Button onClick={() => void navigate(ROUTES.invoices)}>Find the bill</Button>;
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Returns · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="text-lg font-medium">Returns</h1>
        <SearchInput label="Search returns" hideLabel placeholder="Return or bill number" maxLength={30} className="w-full max-md:order-3 md:ms-auto md:w-72" defaultValue={search} onSearch={(text) => { if (text.trim() !== search) show(text.trim(), 1); }} />
        <Button className="max-md:ms-auto" onClick={() => void navigate(ROUTES.invoices)}>New Return</Button>
      </header>
      <AsyncView
        data={returns.data} isLoading={returns.isLoading} error={returns.error && getErrorMessage(returns.error)} onRetry={() => void returns.refetch()} isEmpty={({ total }) => total === 0}
        empty={<div className="p-4 md:p-6">{search ? <NoResults /> : <EmptyState icon={Undo2} title="No returns yet" description="Open the bill of the customer and choose Return." action={start} />}</div>}
      >
        {({ items, total, pageSize }) => (
          <>
            <table aria-busy={returns.isPlaceholderData} className={cn('w-full text-sm', returns.isPlaceholderData && 'opacity-60')}>
              <thead className="border-b border-line bg-page text-xs text-muted uppercase">
                <tr>
                  <th scope="col" className={`${cell} md:ps-6`}>Return number</th><th scope="col" className={`${cell} hidden md:table-cell`}>Date</th><th scope="col" className={`${cell} hidden md:table-cell`}>Bill</th>
                  <th scope="col" className={`${cell} hidden lg:table-cell`}>Reason</th><th scope="col" className={`${cell} hidden lg:table-cell`}>Paid back by</th><th scope="col" className={`${amount} md:pe-6`}>Refund</th>
                </tr>
              </thead>
              <tbody>
                {items.map(({ id, number, saleId, saleNumber, returnedAt, reason, cashier, method, total: sum }) => (
                  <tr key={id} className="border-b border-line hover:bg-page">
                    <td className={`${cell} md:ps-6`}><Link to={generatePath(ROUTES.return, { returnId: id })} className={`font-medium ${link}`}>{number}</Link><p className="mt-0.5 text-xs text-muted md:hidden">{formatMoment(returnedAt)}</p></td>
                    <td className={`${cell} hidden md:table-cell`}>{formatMoment(returnedAt)}<p className="text-xs text-muted">{cashier}</p></td>
                    <td className={`${cell} hidden md:table-cell`}><Link to={generatePath(ROUTES.invoice, { saleId })} className={link}>{saleNumber}</Link></td>
                    <td className={`${cell} hidden break-words lg:table-cell`}>{reason}</td><td className={`${cell} hidden lg:table-cell`}>{method && METHOD_LABELS[method]}</td><td className={`${amount} font-medium md:pe-6`}>{format(sum)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PageNav page={page} pageSize={pageSize} total={total} count={items.length} onPage={(next) => show(search, next)} />
          </>
        )}
      </AsyncView>
    </div>
  );
}
