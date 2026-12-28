import { Download, History, MoreVertical, Plus, UserRound } from 'lucide-react';
import { generatePath, Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { rowLink, SplitView } from '@/components/layout/split';
import { PageNav } from '@/components/shared/pagination';
import { AsyncView, EmptyState, NoResults } from '@/components/shared/states';
import { Button, IconButton } from '@/components/ui/button';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { SearchInput } from '@/components/ui/fields';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { CustomerDetails } from '../components/CustomerDetails';
import { CustomerDialog } from '../components/CustomerDialog';
import { useCustomers } from '../hooks/useCustomers';

const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** Everyone who buys here, by name, and the open one beside them. `?new=1` starts with the form. */
export function CustomersPage() {
  const navigate = useNavigate();
  const { customerId } = useParams();
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const { can } = usePermission();
  const canAdd = can('customer.add');
  const canImport = can('customer.manage');
  const startImport = () => void navigate(ROUTES.importCustomers);
  const customers = useCustomers({ search, page });
  const { currency, format } = useMoney();
  const listOf = (text: string, next: number) => ({ ...(text && { search: text }), ...(next > 1 && { page: String(next) }) });
  const show = (text: string, next: number, adding = false) => setParams({ ...listOf(text, next), ...(adding && { new: '1' }) }, { replace: true });
  /** The list as it is, without the form. */
  const address = new URLSearchParams(listOf(search, page)).toString();
  const add = <Button leftIcon={Plus} onClick={() => show(search, page, true)}>New Customer</Button>;
  return (
    <SplitView details={customerId && <CustomerDetails key={customerId} customerId={customerId} onClose={() => void navigate({ pathname: ROUTES.customers, search: address })} />}>
      {!customerId && <title>{`Customers · ${appConfig.name}`}</title>}
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="me-auto text-lg font-semibold">Customers</h1>
        <SearchInput label="Search customers" hideLabel placeholder="Name, phone or GSTIN" maxLength={100} className="w-full max-md:order-last md:w-72" defaultValue={search} onSearch={(text) => { if (text.trim() !== search) show(text.trim(), 1); }} />
        {canAdd && add}
        {canImport && (
          <DropdownMenu
            placement="bottom-end"
            items={[{ label: 'Import Customers', icon: Download, onSelect: startImport }, { label: 'Import History', icon: History, onSelect: () => void navigate(ROUTES.customerImportHistory) }]}
            trigger={(props) => <IconButton {...props} icon={MoreVertical} label="More" variant="outline" />}
          />
        )}
      </header>
      <AsyncView
        data={customers.data} isLoading={customers.isLoading} error={customers.error && getErrorMessage(customers.error)} onRetry={() => void customers.refetch()} isEmpty={({ total }) => total === 0}
        empty={<div className="p-4 md:p-6">{search ? <NoResults /> : <EmptyState icon={UserRound} title="No customers yet" description="Add them here, from a file, or while billing. Then you see what each one bought." {...(canAdd && { action: <div className="flex flex-wrap justify-center gap-2">{add}{canImport && <Button variant="outline" onClick={startImport}>Import Customers</Button>}</div> })} />}</div>}
      >
        {({ items, total, pageSize }) => (
          <>
            <table aria-busy={customers.isPlaceholderData} className={cn('w-full text-sm', customers.isPlaceholderData && 'opacity-60')}>
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th scope="col" className={`${cell} ps-4 md:ps-6`}>Name</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Phone</th><th scope="col" className={`${cell} hidden @4xl:table-cell`}>{currency === 'INR' ? 'GSTIN' : 'Tax number'}</th>
                  <th scope="col" className={`${cell} hidden @4xl:table-cell`}>Last bill</th><th scope="col" className={`${amount} hidden @2xl:table-cell`}>Bills</th><th scope="col" className={`${amount} pe-4 md:pe-6`}>Spent</th>
                </tr>
              </thead>
              <tbody>
                {items.map(({ id, name, phone, taxNumber, bills, spent, lastBillAt }) => (
                  <tr key={id} className={cn('relative border-b border-line', id === customerId ? 'bg-primary-subtle' : 'hover:bg-page')}>
                    <td className={`${cell} ps-4 md:ps-6`}>
                      <Link to={{ pathname: generatePath(ROUTES.customer, { customerId: id }), search: address }} aria-current={id === customerId ? 'true' : undefined} className={`break-words ${rowLink}`}>{name}</Link>
                      {phone && <p className="mt-0.5 text-xs text-muted @2xl:hidden">{phone}</p>}
                    </td>
                    <td className={`${cell} hidden @2xl:table-cell`}>{phone}</td><td className={`${cell} hidden @4xl:table-cell`}>{taxNumber}</td>
                    <td className={`${cell} hidden @4xl:table-cell`}>{lastBillAt && formatMoment(lastBillAt)}</td><td className={`${amount} hidden @2xl:table-cell`}>{bills}</td><td className={`${amount} font-medium pe-4 md:pe-6`}>{format(spent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PageNav page={page} pageSize={pageSize} total={total} count={items.length} onPage={(next) => show(search, next)} />
          </>
        )}
      </AsyncView>
      {canAdd && params.has('new') && <CustomerDialog customer={null} onClose={() => show(search, page)} />}
    </SplitView>
  );
}
