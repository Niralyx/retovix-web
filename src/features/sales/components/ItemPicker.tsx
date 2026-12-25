import { ScanBarcode } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageNav } from '@/components/shared/pagination';
import { AsyncView, EmptyState, NoResults } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import { TileFace } from '@/features/inventory/components/TileFace';
import { useMoney } from '@/features/onboarding';
import { usePermission } from '@/features/auth';
import { cn } from '@/lib/cn';
import { ApiError, getErrorMessage } from '@/services/api-error';
import { setNativeValue } from '@/utils/dom';
import { dialogIsOpen, useFunctionKey } from '../hooks/useFunctionKey';
import { usePosItems } from '../hooks/useSales';
import { salesService, type PosItem, type PosStart } from '../services/sales.service';
import { formatQuantity } from '../utils/sales-text';

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Search, scanner, categories and the items to tap. */
interface ItemPickerProps {
  start: PosStart;
  /** How many of a variant are on the bill. */
  counts: Map<string, number>;
  /** While the customer pays. After it, the next scan can start at once. */
  paused: boolean;
  onPick: (item: PosItem) => void;
}
export function ItemPicker({ start: { sessionId, categories }, counts, paused, onPick }: ItemPickerProps) {
  const field = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const canAdd = usePermission().can('item.manage');
  const [{ search, categoryId, page }, setQuery] = useState({ search: '', categoryId: '', page: 1 });
  const items = usePosItems({ sessionId, search, page, ...(categoryId && { categoryId }) });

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

  const chip = (id: string, name: string) => (
    <button
      key={id} type="button" aria-pressed={categoryId === id} onClick={() => setQuery({ search, categoryId: id, page: 1 })}
      className={cn('min-h-9 shrink-0 rounded-md border px-3 text-sm whitespace-nowrap', focus, categoryId === id ? 'border-foreground bg-foreground font-medium text-surface' : 'border-control-line bg-surface hover:bg-subtle')}
    >
      {name}
    </button>
  );
  return (
    <section aria-label="Items" className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-3 border-b border-line bg-surface p-3 md:px-4">
        <SearchInput
          ref={field} label="Search or scan an item" hideLabel placeholder="Search or scan: name, SKU or barcode (F2)" maxLength={100}
          onSearch={(text) => setQuery((old) => (old.search === text.trim() ? old : { ...old, search: text.trim(), page: 1 }))}
          onKeyDown={(event) => { if (event.key === 'Enter') void scan(event.currentTarget); }}
        />
        {categories.length > 0 && <div role="group" aria-label="Categories" className="-mx-1 scrollbar-slim flex gap-2 overflow-x-auto p-1">{chip('', 'All')}{categories.map(({ id, name }) => chip(id, name))}</div>}
      </div>
      <div className="relative min-h-0 scrollbar-slim flex-1 overflow-y-auto p-3 md:p-4">
        <AsyncView
          data={items.data} isLoading={items.isLoading} error={items.error && getErrorMessage(items.error)} onRetry={() => void items.refetch()} isEmpty={({ total }) => total === 0}
          empty={search || categoryId ? <NoResults /> : <EmptyState icon={ScanBarcode} title="No items for sale yet" description="Add the products and services you sell. Then they show up here." {...(canAdd && { action: <Button onClick={() => void navigate(ROUTES.newItem)}>New Item</Button> })} />}
        >
          {({ items: found, total, pageSize }) => (
            <>
              <ul aria-busy={items.isPlaceholderData} className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-3 lg:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]">
                {found.map((item) => <li key={item.variantId}><Tile item={item} count={counts.get(item.variantId) ?? 0} onPick={onPick} /></li>)}
              </ul>
              {total > pageSize && <PageNav page={page} pageSize={pageSize} total={total} count={Math.min(pageSize, total - (page - 1) * pageSize)} onPage={(next) => setQuery((old) => ({ ...old, page: next }))} />}
            </>
          )}
        </AsyncView>
      </div>
    </section>
  );
}

function Tile({ item, count, onPick }: { item: PosItem; count: number; onPick: (item: PosItem) => void }) {
  const { format } = useMoney();
  const { name, price, onHand, unit, thumbnail } = item;
  const gone = onHand !== null && onHand <= 0;
  return (
    <button
      type="button" disabled={gone || price === null} onClick={() => onPick(item)}
      className={cn('relative flex h-full w-full flex-col overflow-hidden rounded-md border bg-surface text-start enabled:hover:border-foreground enabled:active:bg-primary-subtle disabled:cursor-not-allowed disabled:bg-subtle', count ? 'border-foreground' : 'border-line', focus)}
    >
      <TileFace
        name={name} price={price === null ? 'No price' : format(price)} className={count > 0 && !thumbnail ? 'pe-12' : undefined}
        picture={thumbnail && <img src={thumbnail} alt="" className="size-full object-contain" />}
        note={onHand !== null && <span className={cn('text-xs', gone ? 'text-danger' : 'text-muted')}>{gone ? 'Out of stock' : `${formatQuantity(onHand)} ${unit} in stock`}</span>}
      />
      {count > 0 && <span className="absolute end-2 top-2 min-w-7 rounded-md bg-primary px-1.5 py-0.5 text-center text-sm font-semibold text-on-primary tabular-nums"><span className="sr-only">, on the bill: </span>{formatQuantity(count)}</span>}
    </button>
  );
}
