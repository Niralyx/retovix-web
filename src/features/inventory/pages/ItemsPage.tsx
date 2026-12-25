import { ChevronDown, ChevronLeft, ChevronRight, CircleCheck, CircleOff, Download, History, MoreVertical, Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { generatePath, Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView, EmptyState, NoResults } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { DropdownMenu, type MenuItem } from '@/components/ui/dropdown-menu';
import { SearchInput } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { useOnboardingWizard } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { useChangeItems, useItems } from '../hooks/useItems';
import { itemsService, type ItemPage, type ItemRow, type ItemStatus } from '../services/items.service';

const FILTERS: { id: ItemStatus; title: string }[] = [{ id: 'active', title: 'Active Items' }, { id: 'inactive', title: 'Inactive Items' }, { id: 'all', title: 'All Items' }];
const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const square = `grid size-control shrink-0 place-items-center hover:bg-subtle ${focus}`;
const cell = 'px-3 py-2 text-start align-middle';
const amount = 'px-3 py-2 text-end align-middle tabular-nums';

/** Search, filter and page are in the address, so a reload or a shared link shows the same. */
export function ItemsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filter = FILTERS.find(({ id }) => id === params.get('show')) ?? { id: 'active', title: 'Active Items' };
  const search = params.get('search') ?? '';
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const items = useItems({ search, status: filter.id, page });
  const currency = useOnboardingWizard().data?.currencyTax.currency || appConfig.currency;
  const set = (changes: Record<string, string>) =>
    setParams((old) => {
      const next = new URLSearchParams(old);
      for (const [name, value] of Object.entries(changes)) {
        if (value) next.set(name, value);
        else next.delete(name);
      }
      return next;
    }, { replace: true });
  const add = <Button leftIcon={Plus} onClick={() => void navigate(ROUTES.newItem)}>New Item</Button>;

  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Items · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="sr-only">{filter.title}</h1>
        <DropdownMenu
          items={FILTERS.map(({ id, title }) => ({ label: title, onSelect: () => set({ show: id === 'active' ? '' : id, page: '' }) }))}
          trigger={(props) => (
            <button type="button" {...props} aria-label={`Show: ${filter.title}`} className={`flex min-h-10 items-center gap-1.5 text-lg font-medium ${focus}`}>
              {filter.title}<ChevronDown aria-hidden className="size-4 text-primary" />
            </button>
          )}
        />
        <div className="ms-auto flex items-center gap-2 max-md:order-3 max-md:w-full">
          <SearchInput label="Search items" hideLabel placeholder="Name, SKU or barcode" maxLength={100} className="w-full md:w-72" defaultValue={search} onSearch={(text) => { if (text.trim() !== search) set({ search: text.trim(), page: '' }); }} />
        </div>
        <div className="flex items-center gap-2 max-md:ms-auto">
          {add}
          <DropdownMenu
            placement="bottom-end"
            items={[{ label: 'Import Items', icon: Download, onSelect: () => void navigate(ROUTES.importItems) }, { label: 'Import History', icon: History, onSelect: () => void navigate(ROUTES.itemImportHistory) }]}
            trigger={(props) => <button type="button" {...props} aria-label="More" className={`${square} border border-control-line`}><MoreVertical aria-hidden className="size-4" /></button>}
          />
        </div>
      </header>
      <AsyncView
        data={items.data} isLoading={items.isLoading} error={items.error && getErrorMessage(items.error)} onRetry={() => void items.refetch()} isEmpty={({ total }) => total === 0}
        empty={(
          <div className="p-4 md:p-6">
            {search ? <NoResults />
              : filter.id === 'inactive' ? <EmptyState icon={Package} title="There are no inactive items" />
                : <EmptyState icon={Package} title="No items yet" description="Add the products and services you sell, one by one or from a file." action={<div className="flex flex-wrap justify-center gap-2">{add}<Button variant="outline" onClick={() => void navigate(ROUTES.importItems)}>Import Items</Button></div>} />}
          </div>
        )}
      >
        {(data) => <ItemTable data={data} currency={currency} busy={items.isPlaceholderData} onPage={(next) => set({ page: next > 1 ? String(next) : '' })} />}
      </AsyncView>
    </div>
  );
}

function ItemTable({ data: { items, total, page, pageSize }, currency, busy, onPage }: { data: ItemPage; currency: string; busy: boolean; onPage: (page: number) => void }) {
  const confirm = useConfirm();
  const navigate = useNavigate();
  /** The form comes back to the same search, filter and page. */
  const state = { list: useLocation().search };
  const change = useChangeItems();
  const pages = Math.ceil(total / pageSize);
  const money = new Intl.NumberFormat(appConfig.locale, { style: 'currency', currency });
  const price = (value: number | null, { variantsCount }: ItemRow) => (value === null ? '' : `${variantsCount > 1 ? 'from ' : ''}${money.format(value)}`);

  const actions = ({ id, name, active }: ItemRow): MenuItem[] => [
    { label: 'Edit', icon: Pencil, onSelect: () => void navigate(generatePath(ROUTES.editItem, { itemId: id }), { state }) },
    {
      label: active ? 'Mark as inactive' : 'Mark as active', icon: active ? CircleOff : CircleCheck,
      onSelect: () => change.mutate(() => itemsService.setActive(id, !active), {
        onSuccess: () => void toast.success(`${name} is ${active ? 'inactive' : 'active'}.`), onError: (error) => void toast.error(getErrorMessage(error)),
      }),
    },
    {
      label: 'Delete', icon: Trash2, danger: true,
      onSelect: () => void confirm({
        title: `Delete ${name}?`, message: 'The item, its variants and its pictures will be deleted.', confirmLabel: 'Delete', variant: 'danger',
        onConfirm: async () => { await change.mutateAsync(() => itemsService.remove(id)); },
      }),
    },
  ];

  // The last item of the last page was deleted.
  if (!items.length) return <div className="p-6 text-center"><Button variant="outline" onClick={() => onPage(Math.max(1, pages))}>Go to the last page</Button></div>;
  return (
    <>
      <table aria-busy={busy} className={cn('w-full text-sm', busy && 'opacity-60')}>
        <thead className="border-b border-line bg-page text-xs text-muted uppercase">
          <tr>
            <th scope="col" className={`${cell} md:ps-6`}>Name</th><th scope="col" className={`${cell} hidden lg:table-cell`}>SKU</th><th scope="col" className={`${cell} hidden lg:table-cell`}>Category</th>
            <th scope="col" className={`${cell} hidden md:table-cell`}>Unit</th><th scope="col" className={amount}>Selling price</th><th scope="col" className={`${amount} hidden md:table-cell`}>Cost price</th>
            <th scope="col" className="w-14"><span className="sr-only">{uiText.actions}</span></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-line hover:bg-page">
              <td className={`${cell} md:ps-6`}>
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-page text-muted">
                    {item.thumbnail ? <img src={item.thumbnail} alt="" className="size-full object-contain" /> : <Package aria-hidden className="size-4" />}
                  </span>
                  <div className="min-w-0">
                    <Link to={generatePath(ROUTES.editItem, { itemId: item.id })} state={state} className={`font-medium break-words text-primary hover:underline ${focus}`}>{item.name}</Link>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                      {item.variantsCount > 0 && <span>{item.variantsCount} {item.variantsCount === 1 ? 'variant' : 'variants'}</span>}
                      {item.kind === 'service' && <span>Service</span>}
                      {item.sku && <span className="break-all lg:hidden">{item.sku}</span>}
                      {!item.active && <Badge>Inactive</Badge>}
                    </p>
                  </div>
                </div>
              </td>
              <td className={`${cell} hidden break-all lg:table-cell`}>{item.sku}</td><td className={`${cell} hidden lg:table-cell`}>{item.category}</td><td className={`${cell} hidden md:table-cell`}>{item.unit}</td>
              <td className={amount}>{price(item.sellingPrice, item)}</td><td className={`${amount} hidden md:table-cell`}>{price(item.costPrice, item)}</td>
              <td className="py-2">
                <DropdownMenu
                  placement="bottom-end" items={actions(item)}
                  trigger={(props) => <button type="button" {...props} aria-label={uiText.actionsFor(item.name)} className={square}><MoreVertical aria-hidden className="size-4" /></button>}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <nav aria-label="Pages" className="flex items-center justify-end gap-3 px-4 py-3 text-sm md:px-6">
        <p role="status" className="text-muted tabular-nums">{(page - 1) * pageSize + 1} - {(page - 1) * pageSize + items.length} of {total}</p>
        {pages > 1 && (
          <>
            <IconButton icon={ChevronLeft} variant="outline" label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)} />
            <IconButton icon={ChevronRight} variant="outline" label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)} />
          </>
        )}
      </nav>
    </>
  );
}
