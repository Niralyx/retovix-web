import { Plus, UserRound } from 'lucide-react';
import { generatePath, Link, useSearchParams } from 'react-router-dom';
import { PageNav } from '@/components/shared/pagination';
import { AsyncView, EmptyState, NoResults } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/fields';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { CustomerDialog } from '../components/CustomerDialog';
import { useCustomers } from '../hooks/useCustomers';

const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** Everyone who buys here, by name. `?new=1` starts with the form. */
export function CustomersPage() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const canAdd = usePermission().can('customer.add');
  const customers = useCustomers({ search, page });
  const { currency, format } = useMoney();
  const show = (text: string, next: number, adding = false) => setParams({ ...(text && { search: text }), ...(next > 1 && { page: String(next) }), ...(adding && { new: '1' }) }, { replace: true });
  const add = <Button leftIcon={Plus} onClick={() => show(search, page, true)}>New Customer</Button>;
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Customers · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="me-auto text-lg font-medium">Customers</h1>
        <SearchInput label="Search customers" hideLabel placeholder="Name, phone or GSTIN" maxLength={100} className="w-full max-md:order-last md:w-72" defaultValue={search} onSearch={(text) => { if (text.trim() !== search) show(text.trim(), 1); }} />
        {canAdd && add}
      </header>
      <AsyncView
        data={customers.data} isLoading={customers.isLoading} error={customers.error && getErrorMessage(customers.error)} onRetry={() => void customers.refetch()} isEmpty={({ total }) => total === 0}
        empty={<div className="p-4 md:p-6">{search ? <NoResults /> : <EmptyState icon={UserRound} title="No customers yet" description="Add them here, or while billing. Then you see what each one bought." {...(canAdd && { action: add })} />}</div>}
      >
        {({ items, total, pageSize }) => (
          <>
            <table aria-busy={customers.isPlaceholderData} className={cn('w-full text-sm', customers.isPlaceholderData && 'opacity-60')}>
              <thead className="border-b border-line bg-page text-xs text-muted uppercase">
                <tr>
                  <th scope="col" className={`${cell} md:ps-6`}>Name</th><th scope="col" className={`${cell} hidden md:table-cell`}>Phone</th><th scope="col" className={`${cell} hidden lg:table-cell`}>{currency === 'INR' ? 'GSTIN' : 'Tax number'}</th>
                  <th scope="col" className={`${cell} hidden lg:table-cell`}>Last bill</th><th scope="col" className={`${amount} hidden md:table-cell`}>Bills</th><th scope="col" className={`${amount} md:pe-6`}>Spent</th>
                </tr>
              </thead>
              <tbody>
                {items.map(({ id, name, phone, taxNumber, bills, spent, lastBillAt }) => (
                  <tr key={id} className="border-b border-line hover:bg-page">
                    <td className={`${cell} md:ps-6`}>
                      <Link to={generatePath(ROUTES.customer, { customerId: id })} className="rounded-md font-medium break-words text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">{name}</Link>
                      {phone && <p className="mt-0.5 text-xs text-muted md:hidden">{phone}</p>}
                    </td>
                    <td className={`${cell} hidden md:table-cell`}>{phone}</td><td className={`${cell} hidden lg:table-cell`}>{taxNumber}</td>
                    <td className={`${cell} hidden lg:table-cell`}>{lastBillAt && formatMoment(lastBillAt)}</td><td className={`${amount} hidden md:table-cell`}>{bills}</td><td className={`${amount} font-medium md:pe-6`}>{format(spent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PageNav page={page} pageSize={pageSize} total={total} count={items.length} onPage={(next) => show(search, next)} />
          </>
        )}
      </AsyncView>
      {canAdd && params.has('new') && <CustomerDialog customer={null} onClose={() => show(search, page)} />}
    </div>
  );
}
