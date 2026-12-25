import { ClipboardList, Download, History, MoreVertical, Plus } from 'lucide-react';
import { generatePath, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PageNav } from '@/components/shared/pagination';
import { AsyncView, EmptyState, NoResults } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { SearchInput } from '@/components/ui/fields';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { formatIso } from '@/utils/date';
import { reasonOf } from '../data/reasons';
import { useAdjustments } from '../hooks/useStock';

const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** Every correction of the stock, newest first. Search and page are in the address. */
export function AdjustmentsPage() {
  const navigate = useNavigate();
  const canManage = usePermission().can('stock.manage');
  // The file can name any store.
  const canImport = useCurrentOrganization()?.allBranches;
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const adjustments = useAdjustments({ search, page });
  const money = useMoney();
  const show = (text: string, next: number) => setParams({ ...(text && { search: text }), ...(next > 1 && { page: String(next) }) }, { replace: true });
  const add = <Button leftIcon={Plus} onClick={() => void navigate(ROUTES.newAdjustment)}>New Adjustment</Button>;

  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Stock Adjustments · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="text-lg font-medium">Stock Adjustments</h1>
        <div className="ms-auto max-md:order-3 max-md:w-full">
          <SearchInput label="Search adjustments" hideLabel placeholder="Number, item or reference" maxLength={100} className="w-full md:w-72" defaultValue={search} onSearch={(text) => { if (text.trim() !== search) show(text.trim(), 1); }} />
        </div>
        {canManage && <div className="flex items-center gap-2 max-md:ms-auto">
          {add}
          {canImport && <DropdownMenu
            placement="bottom-end"
            items={[{ label: 'Import Opening Stock', icon: Download, onSelect: () => void navigate(ROUTES.importOpeningStock) }, { label: 'Import History', icon: History, onSelect: () => void navigate(ROUTES.openingStockImportHistory) }]}
            trigger={(props) => <button type="button" {...props} aria-label="More" className={`grid size-control shrink-0 place-items-center border border-control-line hover:bg-subtle ${focus}`}><MoreVertical aria-hidden className="size-4" /></button>}
          />}
        </div>}
      </header>
      <AsyncView
        data={adjustments.data} isLoading={adjustments.isLoading} error={adjustments.error && getErrorMessage(adjustments.error)} onRetry={() => void adjustments.refetch()} isEmpty={({ total }) => total === 0}
        empty={(
          <div className="p-4 md:p-6">
            {search ? <NoResults /> : (
              <EmptyState
                icon={ClipboardList} title="No adjustments yet" description="Enter your opening stock, or correct it after a count, damage or loss."
                {...(canManage && { action: <div className="flex flex-wrap justify-center gap-2">{add}{canImport && <Button variant="outline" onClick={() => void navigate(ROUTES.importOpeningStock)}>Import Opening Stock</Button>}</div> })}
              />
            )}
          </div>
        )}
      >
        {({ items, total, pageSize }) => (
          <>
            <table aria-busy={adjustments.isPlaceholderData} className={cn('w-full text-sm', adjustments.isPlaceholderData && 'opacity-60')}>
              <thead className="border-b border-line bg-page text-xs text-muted uppercase">
                <tr>
                  <th scope="col" className={`${cell} md:ps-6`}>Number</th><th scope="col" className={cell}>Reason</th><th scope="col" className={`${cell} hidden lg:table-cell`}>Description</th>
                  <th scope="col" className={`${cell} hidden lg:table-cell`}>Reference</th><th scope="col" className={`${amount} hidden md:table-cell`}>Items</th><th scope="col" className={amount}>Stock value</th>
                  <th scope="col" className={`${cell} hidden md:table-cell md:pe-6`}>Created by</th>
                </tr>
              </thead>
              <tbody>
                {items.map(({ id, number, date, reason, note, reference, itemsCount, value, createdBy, reversed }) => (
                  <tr key={id} className="border-b border-line hover:bg-page">
                    <td className={`${cell} md:ps-6`}>
                      <Link to={generatePath(ROUTES.adjustment, { adjustmentId: id })} className={`font-medium text-primary hover:underline ${focus}`}>{number}</Link>
                      <p className="mt-0.5 text-xs text-muted">{formatIso(date, 'en-GB', { dateStyle: 'medium' })}</p>
                    </td>
                    <td className={cell}><span className="flex flex-wrap items-center gap-2">{reasonOf(reason)?.label}{reversed && <Badge>Undone</Badge>}</span></td>
                    <td className={`${cell} hidden max-w-xs truncate lg:table-cell`}>{note}</td><td className={`${cell} hidden break-all lg:table-cell`}>{reference}</td>
                    <td className={`${amount} hidden md:table-cell`}>{itemsCount}</td><td className={amount}>{money.format(value)}</td><td className={`${cell} hidden md:table-cell md:pe-6`}>{createdBy}</td>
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
