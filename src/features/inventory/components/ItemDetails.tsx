import { History, Pencil, Tag } from 'lucide-react';
import type { ReactNode } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import { DetailsPane, Facts } from '@/components/layout/split';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { getErrorMessage } from '@/services/api-error';
import { useItemDetails } from '../hooks/useItems';
import type { Item } from '../services/items.service';
import { SavedPicture } from './SavedPicture';

interface ItemDetailsProps {
  id: string;
  /** From the list. Undefined when the item is not on this page of it; null when its stock is not tracked. */
  onHand: number | null | undefined;
  /** The address of the list, to come back to. */
  list: string;
  onClose: () => void;
}

/** One item beside the list. Phones show it instead of the list. */
export function ItemDetails({ id, onHand, list, onClose }: ItemDetailsProps) {
  const navigate = useNavigate();
  const canManage = usePermission().can('item.manage');
  const item = useItemDetails(id);
  return (
    <DetailsPane
      noun="item" list="Items" onClose={onClose}
      actions={canManage && <Button variant="outline" size="sm" leftIcon={Pencil} onClick={() => void navigate(generatePath(ROUTES.editItem, { itemId: id }), { state: { list } })}>Edit</Button>}
    >
      <AsyncView data={item.data} isLoading={item.isLoading} error={item.error && getErrorMessage(item.error)} onRetry={() => void item.refetch()}>
        {(data) => <Details item={data} onHand={onHand} />}
      </AsyncView>
    </DetailsPane>
  );
}

function Details({ item, onHand }: { item: Item; onHand: number | null | undefined }) {
  const { format } = useMoney();
  const navigate = useNavigate();
  const { can } = usePermission();
  const { name, active, kind, images, sellingPrice, mrp, costPrice, reorderPoint, unit, sku, category, brand, manufacturer, hsnCode, identifiers, description, attributes, variants, tracked } = item;
  const facts: [string, ReactNode][] = [
    ['In stock', onHand ?? null], ['Reorder at', reorderPoint], ['MRP', mrp !== null && format(mrp)], ['Cost price', costPrice !== null && format(costPrice)], ['SKU', sku], ['Category', category], ['Unit', unit], ['Brand', brand], ['Manufacturer', manufacturer],
    ['HSN code', hsnCode], ['EAN', identifiers.ean], ['UPC', identifiers.upc], ['ISBN', identifiers.isbn], ['MPN', identifiers.mpn],
  ];
  return (
    <div className="flex flex-col gap-5 p-4 lg:p-6">
      {images.front && <div className="aspect-[4/3] max-h-56 overflow-hidden rounded-md border border-line"><SavedPicture id={images.front} alt={name} /></div>}
      <div>
        <h2 className="text-xl font-semibold break-words">{name}</h2>
        {(!active || kind === 'service') && <div className="mt-1 flex gap-2">{!active && <Badge>Inactive</Badge>}{kind === 'service' && <Badge>Service</Badge>}</div>}
        {!variants.length && <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{sellingPrice === null ? 'Not for sale' : format(sellingPrice)}</p>}
        {description && <p className="mt-2 text-sm break-words whitespace-pre-line text-muted">{description}</p>}
      </div>
      <Facts facts={facts} />
      <div className="flex flex-wrap gap-2 empty:hidden">
        {tracked && can('stock.view') && <Button variant="outline" leftIcon={History} onClick={() => void navigate(generatePath(ROUTES.stockHistory, { itemId: item.id }))}>Stock History</Button>}
        {active && can('item.manage') && <Button variant="outline" leftIcon={Tag} onClick={() => void navigate(`${ROUTES.labels}?item=${item.id}`)}>Print Labels</Button>}
      </div>
      {variants.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold">Variants by {attributes.map((attribute) => attribute.name).join(' and ')}</h3>
          <ul className="mt-2 divide-y divide-line text-sm">
            {variants.map((variant) => {
              const price = variant.sellingPrice ?? sellingPrice;
              return (
                <li key={variant.options.join('/')} className="flex justify-between gap-4 py-2">
                  <span className="min-w-0 break-words">{variant.options.join(' / ')}{variant.sku && <span className="block text-xs text-muted">{variant.sku}</span>}</span>
                  <span className="shrink-0 font-medium tabular-nums">{price === null ? 'No price' : format(price)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
