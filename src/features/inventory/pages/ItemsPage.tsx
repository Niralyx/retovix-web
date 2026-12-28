import { ChevronDown, CircleCheck, CircleOff, Download, History, MoreVertical, Package, Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { generatePath, Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { rowLink, SplitView } from '@/components/layout/split';
import { useConfirm } from '@/components/shared/confirm';
import { PageNav } from '@/components/shared/pagination';
import { AsyncView, EmptyState, NoResults } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, type MenuItem } from '@/components/ui/dropdown-menu';
import { SearchInput } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { ItemDetails } from '../components/ItemDetails';
import { useChangeItems, useItems } from '../hooks/useItems';
import { itemsService, type ItemPage, type ItemRow, type ItemStatus } from '../services/items.service';

const FILTERS: { id: ItemStatus; title: string }[] = [{ id: 'active', title: 'Active Items' }, { id: 'low', title: 'Low Stock' }, { id: 'inactive', title: 'Inactive Items' }, { id: 'all', title: 'All Items' }];
const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const square = `grid size-control shrink-0 place-items-center hover:bg-subtle ${focus}`;
const cell = 'px-3 py-2 text-start align-middle';
const amount = 'px-3 py-2 text-end align-middle tabular-nums';

/** Search, filter, page and the open item are in the address, so a reload or a shared link shows the same. */
export function ItemsPage() {
  const navigate = useNavigate();
  const canManage = usePermission().can('item.manage');
  const [params, setParams] = useSearchParams();
  const filter = FILTERS.find(({ id }) => id === params.get('show')) ?? { id: 'active', title: 'Active Items' };
  const search = params.get('search') ?? '';
  const openId = params.get('item');
  const address = useLocation().search;
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const items = useItems({ search, status: filter.id, page });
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
    <SplitView details={openId && <ItemDetails key={openId} id={openId} list={address} onHand={items.data?.items.find(({ id }) => id === openId)?.onHand} onClose={() => set({ item: '' })} />}>
      <title>{`Items · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="sr-only">{filter.title}</h1>
        <DropdownMenu
          items={FILTERS.map(({ id, title }) => ({ label: title, onSelect: () => set({ show: id === 'active' ? '' : id, page: '', item: '' }) }))}
          trigger={(props) => (
            <button type="button" {...props} aria-label={`Show: ${filter.title}`} className={`flex min-h-10 items-center gap-1.5 text-lg font-semibold ${focus}`}>
              {filter.title}<ChevronDown aria-hidden className="size-4 text-primary" />
            </button>
          )}
        />
        <div className="ms-auto flex items-center gap-2 max-md:order-3 max-md:w-full">
          <SearchInput label="Search items" hideLabel placeholder="Name, SKU or barcode" maxLength={100} className="w-full md:w-72" defaultValue={search} onSearch={(text) => { if (text.trim() !== search) set({ search: text.trim(), page: '', item: '' }); }} />
        </div>
        {canManage && <div className="flex items-center gap-2 max-md:ms-auto">
          {add}
          <DropdownMenu
            placement="bottom-end"
            items={[{ label: 'Import Items', icon: Download, onSelect: () => void navigate(ROUTES.importItems) }, { label: 'Import History', icon: History, onSelect: () => void navigate(ROUTES.itemImportHistory) }]}
            trigger={(props) => <button type="button" {...props} aria-label="More" className={`${square} border border-control-line`}><MoreVertical aria-hidden className="size-4" /></button>}
          />
        </div>}
      </header>
      <AsyncView
        data={items.data} isLoading={items.isLoading} error={items.error && getErrorMessage(items.error)} onRetry={() => void items.refetch()} isEmpty={({ total }) => total === 0}
        empty={(
          <div className="p-4 md:p-6">
            {search ? <NoResults />
              : filter.id === 'inactive' ? <EmptyState icon={Package} title="There are no inactive items" />
              : filter.id === 'low' ? <EmptyState icon={Package} title="No item is low" description="Items show here when their stock falls to their reorder point. You set it when you edit an item." />
                : <EmptyState icon={Package} title="No items yet" description="Add the products and services you sell, one by one or from a file." {...(canManage && { action: <div className="flex flex-wrap justify-center gap-2">{add}<Button variant="outline" onClick={() => void navigate(ROUTES.importItems)}>Import Items</Button></div> })} />}
          </div>
        )}
      >
        {(data) => <ItemTable data={data} busy={items.isPlaceholderData} openId={openId} onClose={() => set({ item: '' })} onPage={(next) => set({ page: next > 1 ? String(next) : '', item: '' })} />}
      </AsyncView>
    </SplitView>
  );
}

interface ItemTableProps {
  data: ItemPage;
  busy: boolean;
  /** Its details take the room of the smaller columns. */
  openId: string | null;
  onClose: () => void;
  onPage: (page: number) => void;
}

function ItemTable({ data: { items, total, page, pageSize }, busy, openId, onClose, onPage }: ItemTableProps) {
  const confirm = useConfirm();
  const navigate = useNavigate();
  /** The form comes back to the same search, filter and page. */
  const { search } = useLocation();
  const state = { list: search };
  const detailsOf = (id: string) => {
    const next = new URLSearchParams(search);
    next.set('item', id);
    return { search: next.toString() };
  };
  const wide = openId ? 'hidden' : 'hidden lg:table-cell';
  const middle = openId ? 'hidden' : 'hidden md:table-cell';
  const change = useChangeItems();
  const pages = Math.ceil(total / pageSize);
  const { can } = usePermission();
  const canManage = can('item.manage');
  const seesCosts = can('cost.view');
  const money = useMoney();
  const price = (value: number | null, { variantsCount }: ItemRow) => (value === null ? '' : `${variantsCount > 1 ? 'from ' : ''}${money.format(value)}`);

  const actions = ({ id, name, active }: ItemRow): MenuItem[] => [
    { label: 'Edit', icon: Pencil, onSelect: () => void navigate(generatePath(ROUTES.editItem, { itemId: id }), { state }) },
    ...(active ? [{ label: 'Print labels', icon: Tag, onSelect: () => void navigate(`${ROUTES.labels}?item=${id}`) }] : []),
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
        onConfirm: async () => { await change.mutateAsync(() => itemsService.remove(id)); if (id === openId) onClose(); },
      }),
    },
  ];

  // The last item of the last page was deleted.
  if (!items.length) return <div className="p-6 text-center"><Button variant="outline" onClick={() => onPage(Math.max(1, pages))}>Go to the last page</Button></div>;
  return (
    <>
      <table aria-busy={busy} className={cn('w-full text-sm', busy && 'opacity-60')}>
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            <th scope="col" className={`${cell} md:ps-6`}>Name</th><th scope="col" className={`${cell} ${wide}`}>SKU</th><th scope="col" className={`${cell} ${wide}`}>Category</th>
            <th scope="col" className={`${cell} ${middle}`}>Unit</th><th scope="col" className={`${amount} hidden md:table-cell`}>Stock on hand</th><th scope="col" className={amount}>Selling price</th>{seesCosts && <th scope="col" className={`${amount} ${middle}`}>Cost price</th>}
            {canManage && <th scope="col" className="w-14"><span className="sr-only">{uiText.actions}</span></th>}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className={cn('relative border-b border-line', item.id === openId ? 'bg-primary-subtle' : 'hover:bg-page')}>
              <td className={`${cell} md:ps-6`}>
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md border border-line bg-page text-muted">
                    {item.thumbnail ? <img src={item.thumbnail} alt="" className="size-full object-contain" /> : <Package aria-hidden className="size-4" />}
                  </span>
                  <div className="min-w-0">
                    <Link to={detailsOf(item.id)} aria-current={item.id === openId ? 'true' : undefined} className={`break-words ${rowLink}`}>{item.name}</Link>
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                      {item.variantsCount > 0 && <span>{item.variantsCount} {item.variantsCount === 1 ? 'variant' : 'variants'}</span>}
                      {item.kind === 'service' && <span>Service</span>}
                      {item.sku && <span className="break-all lg:hidden">{item.sku}</span>}
                      {item.onHand !== null && <span className="md:hidden">{item.onHand} in stock</span>}
                      {item.lowVariants > 0 && <Badge variant="primary" size="sm">{item.variantsCount > 1 ? `${item.lowVariants} of ${item.variantsCount} low` : 'Low stock'}</Badge>}
                      {!item.active && <Badge>Inactive</Badge>}
                    </p>
                  </div>
                </div>
              </td>
              <td className={cn(cell, 'break-all', wide)}>{item.sku}</td><td className={`${cell} ${wide}`}>{item.category}</td><td className={`${cell} ${middle}`}>{item.unit}</td>
              <td className={`${amount} hidden md:table-cell`}>{item.onHand}</td><td className={amount}>{price(item.sellingPrice, item)}</td>{seesCosts && <td className={`${amount} ${middle}`}>{price(item.costPrice, item)}</td>}
              {canManage && <td className="py-2">
                <DropdownMenu
                  placement="bottom-end" items={actions(item)}
                  trigger={(props) => <button type="button" {...props} aria-label={uiText.actionsFor(item.name)} className={`relative ${square}`}><MoreVertical aria-hidden className="size-4" /></button>}
                />
              </td>}
            </tr>
          ))}
        </tbody>
      </table>
      <PageNav page={page} pageSize={pageSize} total={total} count={items.length} onPage={onPage} />
    </>
  );
}
