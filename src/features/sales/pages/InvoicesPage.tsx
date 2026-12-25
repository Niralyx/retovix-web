import { ReceiptText } from 'lucide-react';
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
import { useSales } from '../hooks/useSales';
import { METHOD_LABELS } from '../utils/sales-text';

const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** Every bill, newest first. */
export function InvoicesPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const sales = useSales({ search, page });
  const { format } = useMoney();
  const show = (text: string, next: number) => setParams({ ...(text && { search: text }), ...(next > 1 && { page: String(next) }) }, { replace: true });
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Invoices · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="text-lg font-medium">Invoices</h1>
        <SearchInput label="Search invoices" hideLabel placeholder="Bill number" maxLength={30} className="w-full md:ms-auto md:w-72" defaultValue={search} onSearch={(text) => { if (text.trim() !== search) show(text.trim(), 1); }} />
      </header>
      <AsyncView
        data={sales.data} isLoading={sales.isLoading} error={sales.error && getErrorMessage(sales.error)} onRetry={() => void sales.refetch()} isEmpty={({ total }) => total === 0}
        empty={<div className="p-4 md:p-6">{search ? <NoResults /> : <EmptyState icon={ReceiptText} title="No invoices yet" description="Every bill you make at a register is listed here." action={<Button onClick={() => void navigate(ROUTES.pos)}>Start Billing</Button>} />}</div>}
      >
        {({ items, total, pageSize }) => (
          <>
            <table aria-busy={sales.isPlaceholderData} className={cn('w-full text-sm', sales.isPlaceholderData && 'opacity-60')}>
              <thead className="border-b border-line bg-page text-xs text-muted uppercase">
                <tr>
                  <th scope="col" className={`${cell} md:ps-6`}>Bill number</th><th scope="col" className={`${cell} hidden md:table-cell`}>Date</th><th scope="col" className={`${cell} hidden lg:table-cell`}>Register</th>
                  <th scope="col" className={`${amount} hidden lg:table-cell`}>Items</th><th scope="col" className={`${cell} hidden md:table-cell`}>Paid by</th><th scope="col" className={`${amount} md:pe-6`}>Total</th>
                </tr>
              </thead>
              <tbody>
                {items.map(({ id, number, soldAt, branch, register, cashier, itemsCount, methods, total: sum, refunded, cancelled }) => {
                  const paid = methods.map((method) => METHOD_LABELS[method]).join(', ');
                  return (
                    <tr key={id} className="border-b border-line hover:bg-page">
                      <td className={`${cell} md:ps-6`}>
                        <Link to={generatePath(ROUTES.invoice, { saleId: id })} className={`font-medium text-primary hover:underline ${focus}`}>{number}</Link>
                        <p className="mt-0.5 text-xs text-muted md:hidden">{formatMoment(soldAt)}{paid && ` · ${paid}`}</p>
                      </td>
                      <td className={`${cell} hidden md:table-cell`}>{formatMoment(soldAt)}<p className="text-xs text-muted">{cashier}</p></td>
                      <td className={`${cell} hidden lg:table-cell`}>{register}<p className="text-xs text-muted">{branch}</p></td>
                      <td className={`${amount} hidden lg:table-cell`}>{itemsCount}</td><td className={`${cell} hidden md:table-cell`}>{paid}</td><td className={`${amount} font-medium md:pe-6`}><span className={cancelled ? 'text-muted line-through' : undefined}>{format(sum)}</span>{cancelled && <p className="text-xs font-normal text-danger">Cancelled</p>}{refunded > 0 && <p className="text-xs font-normal text-muted">{refunded < sum ? `${format(refunded)} returned` : 'Returned'}</p>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <PageNav page={page} pageSize={pageSize} total={total} count={items.length} onPage={(next) => show(search, next)} />
          </>
        )}
      </AsyncView>
    </div>
  );
}
