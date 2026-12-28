import { ScanBarcode } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageNav } from '@/components/shared/pagination';
import { AsyncView, EmptyState, NoResults } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { cn } from '@/lib/cn';
import { ApiError, getErrorMessage } from '@/services/api-error';
import { setNativeValue } from '@/utils/dom';
import { dialogIsOpen, useFunctionKey } from '../hooks/useFunctionKey';
import { usePosItems } from '../hooks/useSales';
import { salesService, type PosItem, type PosStart } from '../services/sales.service';
import { categoryColor, categoryColorVar } from '../utils/category-color';
import { CategoryRow } from './CategoryRow';
import { ItemTile, OptionsTile } from './ItemTiles';

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

const POPULAR = 'popular';

/** Search, scanner, categories and the items to tap. */
interface ItemPickerProps {
  start: PosStart;
  /** How many of a variant are on the bill. */
  counts: Map<string, number>;
  /** While the customer pays. After it, the next scan can start at once. */
  paused: boolean;
  onPick: (item: PosItem) => void;
  /** One less of it. */
  onLess: (variantId: string) => void;
}

/** The variants of an item, which the server sends one after the other, become one tile. */
function byProduct(items: PosItem[]) {
  const products = new Map<string, PosItem[]>();
  for (const item of items) products.set(item.productId, [...(products.get(item.productId) ?? []), item]);
  return [...products.values()];
}

export function ItemPicker({ start: { sessionId, categories, popular }, counts, paused, onPick, onLess }: ItemPickerProps) {
  const field = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const canAdd = usePermission().can('item.manage');
  const [{ search, tab, page }, setQuery] = useState({ search: '', tab: popular ? POPULAR : '', page: 1 });
  // Who searches wants every item. Without the words, the popular ones are back.
  const shown = tab === POPULAR && search ? '' : tab;
  const list = useRef<HTMLDivElement>(null);
  const items = usePosItems({ sessionId, search, page, ...(shown === POPULAR ? { popular: true } : shown && { categoryId: shown }) });

  // Scanners type into the field. A phone would open its keyboard, so not there.
  useEffect(() => {
    if (!paused && window.innerWidth >= 1024) field.current?.focus();
  }, [paused]);
  // After a click on a button the next scan still belongs into the field, and its Enter must not press that button.
  // Enter in a quantity comes back to the field too.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || dialogIsOpen()) return;
      const typing = event.target instanceof HTMLInputElement;
      if (typing ? event.key === 'Enter' : event.key.length === 1 && event.key !== ' ') field.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);
  useFunctionKey('F2', () => field.current?.focus());

  /** Enter, which a scanner sends after the code. The field is free at once for the next scan. */
  const scan = async (input: HTMLInputElement) => {
    const code = input.value.trim();
    if (!code) return;
    setNativeValue(input, '');
    try {
      const item = await salesService.scan(sessionId, code);
      if (item.price === null) toast.error(`${item.name} has no price.`);
      else onPick(item);
    } catch (error) {
      const unknown = error instanceof ApiError && error.code === 'ITEM_CODE_UNKNOWN';
      if (!unknown) toast.error(getErrorMessage(error));
      else if (/^\d{6,}$/.test(code)) toast.error(`No item has the barcode ${code}.`);
      // Words, not a code: show what the search finds.
      else if (!input.value) setNativeValue(input, code);
    }
  };

  const toTop = () => { if (list.current) list.current.scrollTop = 0; };
  const categoryOf = new Map(categories.map(({ id, name, color }) => [id, { category: name, colorVar: categoryColorVar(color) }]));
  const chip = (id: string, name: string, color?: string) => (
    <button
      key={id} type="button" aria-pressed={shown === id} onClick={() => { setQuery({ search, tab: id, page: 1 }); toTop(); }}
      className={cn('flex min-h-8 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm whitespace-nowrap transition-colors', focus, shown === id ? 'border-foreground bg-foreground font-medium text-surface' : 'border-line bg-surface text-foreground hover:border-control-line hover:bg-subtle')}
    >
      {color && <span aria-hidden className={cn('size-2 rounded-full', color)} />}
      {name}
    </button>
  );
  return (
    <section aria-label="Items" className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-2.5 border-b border-line bg-surface p-3 md:px-4">
        <SearchInput
          ref={field} label="Search or scan an item" hideLabel placeholder="Search or scan: name, SKU or barcode" maxLength={100}
          suffix={<kbd className="hidden rounded-md border border-line bg-subtle px-1.5 py-0.5 font-sans text-xs font-medium text-muted lg:inline-block">F2</kbd>}
          onSearch={(text) => setQuery((old) => (old.search === text.trim() ? old : { ...old, search: text.trim(), page: 1 }))}
          onKeyDown={(event) => { if (event.key === 'Enter') void scan(event.currentTarget); }}
        />
        {(categories.length > 0 || popular) && <CategoryRow>{popular && chip(POPULAR, 'Popular')}{chip('', 'All')}{categories.map(({ id, name, color }) => chip(id, name, categoryColor(color)))}</CategoryRow>}
      </div>
      <div ref={list} className="relative min-h-0 scrollbar-slim flex-1 overflow-y-auto p-3 md:p-4">
        <AsyncView
          data={items.data} isLoading={items.isLoading} error={items.error && getErrorMessage(items.error)} onRetry={() => void items.refetch()} isEmpty={({ total }) => total === 0}
          empty={search || shown ? <NoResults /> : <EmptyState icon={ScanBarcode} title="No items for sale yet" description="Add the products and services you sell. Then they show up here." {...(canAdd && { action: <Button onClick={() => void navigate(ROUTES.newItem)}>New Item</Button> })} />}
        >
          {({ items: found }) => (
            <ul aria-busy={items.isPlaceholderData} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:gap-3 lg:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
              {byProduct(found).map(([item, ...others]) => item && (
                <li key={item.productId}>
                  {others.length ? <OptionsTile options={[item, ...others]} counts={counts} {...categoryOf.get(item.categoryId)} onPick={onPick} onLess={onLess} />
                    : <ItemTile item={item} count={counts.get(item.variantId) ?? 0} {...categoryOf.get(item.categoryId)} onPick={onPick} onLess={onLess} />}
                </li>
              ))}
            </ul>
          )}
        </AsyncView>
      </div>
      {items.data && items.data.total > 0 && (
        <div className="flex min-h-14 shrink-0 items-center justify-end border-t border-line bg-surface">
          {shown === POPULAR ? (
            <div className="flex flex-1 items-center justify-between gap-3 px-4 text-sm">
              <p className="text-muted">Best sellers of the last 30 days</p>
              <Button variant="outline" size="sm" onClick={() => { setQuery({ search, tab: '', page: 1 }); toTop(); }}>See All Items</Button>
            </div>
          ) : <PageNav page={items.data.page} pageSize={items.data.pageSize} total={items.data.total} count={Math.min(items.data.pageSize, items.data.total - (items.data.page - 1) * items.data.pageSize)} onPage={(next) => { setQuery((old) => ({ ...old, page: next })); toTop(); }} />}
        </div>
      )}
    </section>
  );
}
