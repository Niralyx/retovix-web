import { Layers, Minus, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { TileFace } from '@/features/inventory/components/TileFace';
import { useMoney } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import type { PosItem } from '../services/sales.service';
import { itemInitials } from '../utils/category-color';
import { formatQuantity } from '../utils/sales-text';

const frame = 'group relative flex h-full flex-col overflow-hidden rounded-md border bg-surface transition-colors';
const press = 'relative flex w-full flex-1 flex-col text-start enabled:hover:bg-subtle/40 enabled:active:bg-primary-subtle/50 disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus';
const isGone = ({ onHand }: PosItem) => onHand !== null && onHand <= 0;
const pictureOf = (thumbnail: string | null) => (
  thumbnail && <img src={thumbnail} alt="" className="size-full object-cover transition-transform duration-200 group-enabled:group-hover:scale-105" />
);
const quickAddChip = (
  <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full border border-line bg-subtle text-muted transition-colors group-enabled:group-hover:border-primary group-enabled:group-hover:bg-primary group-enabled:group-hover:text-on-primary">
    <Plus className="size-3.5" />
  </span>
);
const optionsChip = (
  <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full border border-line bg-subtle text-muted transition-colors group-enabled:group-hover:border-primary/40 group-enabled:group-hover:text-primary">
    <Layers className="size-3.5" />
  </span>
);

interface ItemTileProps {
  item: PosItem;
  /** In the window of its options, their name is enough. */
  name?: string;
  /** Omit the media block in compact variant-choice dialogs. */
  showMedia?: boolean;
  /** Category CSS color variable for items without photos and category cue. */
  colorVar?: string | undefined;
  /** How many are on the bill. */
  count: number;
  onPick: (item: PosItem) => void;
  onLess: (variantId: string) => void;
}

/** A tap puts one on the bill. From then on it can be changed here. */
export function ItemTile({ item, name = item.name, showMedia = true, colorVar, count, onPick, onLess }: ItemTileProps) {
  const { format } = useMoney();
  const face = useRef<HTMLButtonElement>(null);
  const { variantId, price, onHand, unit, decimals, thumbnail, low } = item;
  const gone = isGone(item);
  const canTap = !(gone && !count) && price !== null;
  const less = () => {
    // The buttons go away with the last one.
    if (count <= 1) face.current?.focus();
    onLess(variantId);
  };
  return (
    <div className={cn(frame, count ? 'border-primary bg-primary-subtle/30 ring-1 ring-primary' : 'border-line hover:border-control-line')}>
      <button ref={face} type="button" disabled={!canTap} onClick={() => onPick(item)} className={press}>
        <TileFace
          name={name} price={price === null ? 'No price' : format(price)} counted={count > 0}
          categoryColorVar={colorVar}
          picture={showMedia ? pictureOf(thumbnail) : undefined}
          monogram={showMedia && !thumbnail ? { letters: itemInitials(name), colorVar } : undefined}
          trailing={canTap ? quickAddChip : undefined}
          note={gone ? <Badge size="sm" variant="danger" className="bg-surface">Out of stock</Badge> : low && onHand !== null && <Badge size="sm" variant="warning" className="bg-surface">Only {formatQuantity(onHand)}{decimals > 0 && ` ${unit}`} left</Badge>}
        />
        {count > 0 && <span className="sr-only">, on the bill: {formatQuantity(count)}</span>}
      </button>
      {count > 0 && (
        <div className="absolute end-2 bottom-2 flex h-8 items-center gap-0.5 rounded-full bg-primary px-1 text-on-primary">
          <IconButton icon={Minus} size="sm" label={`One less ${item.name}`} className="size-6 rounded-full text-on-primary hover:bg-primary-hover" onClick={less} />
          <span aria-hidden className="min-w-4 px-1 text-center text-xs font-bold tabular-nums">{formatQuantity(count)}</span>
          <IconButton icon={Plus} size="sm" label={`One more ${item.name}`} className="size-6 rounded-full text-on-primary hover:bg-primary-hover" onClick={() => onPick(item)} />
        </div>
      )}
    </div>
  );
}

interface OptionsTileProps extends Pick<ItemTileProps, 'onPick' | 'onLess' | 'colorVar'> {
  options: [PosItem, ...PosItem[]];
  counts: Map<string, number>;
}

/** One tile for all sizes, colours and so on of an item. A tap asks which one. */
export function OptionsTile({ options, counts, colorVar, onPick, onLess }: OptionsTileProps) {
  const { format } = useMoney();
  const [open, setOpen] = useState(false);
  const [{ productName, thumbnail }] = options;
  const count = options.reduce((sum, { variantId }) => sum + (counts.get(variantId) ?? 0), 0);
  const gone = options.every(isGone);
  const there = options.filter((one) => !isGone(one));
  const prices = (there.length ? there : options).flatMap(({ price }) => (price === null ? [] : [price]));
  const lowest = Math.min(...prices);
  return (
    <div className={cn(frame, count ? 'border-primary bg-primary-subtle/30 ring-1 ring-primary' : 'border-line hover:border-control-line')}>
      <button type="button" aria-haspopup="dialog" disabled={(gone && !count) || !prices.length} onClick={() => setOpen(true)} className={press}>
        <TileFace
          name={productName} price={prices.length ? `${prices.some((price) => price > lowest) ? 'from ' : ''}${format(lowest)}` : 'No price'}
          categoryColorVar={colorVar}
          picture={pictureOf(thumbnail)}
          monogram={!thumbnail ? { letters: itemInitials(productName), colorVar } : undefined}
          trailing={!(gone && !count) && prices.length ? optionsChip : undefined}
          note={gone ? <Badge size="sm" variant="danger" className="bg-surface">Out of stock</Badge> : <Badge size="sm" variant="neutral" className="bg-surface">{options.length} options</Badge>}
        />
        {count > 0 && <span className="sr-only">, on the bill: {formatQuantity(count)}</span>}
      </button>
      {count > 0 && (
        <span aria-hidden className="pointer-events-none absolute end-3 top-3 z-1 min-w-6 rounded-full bg-primary px-2 py-0.5 text-center text-xs font-bold text-on-primary tabular-nums">{formatQuantity(count)}</span>
      )}
      {open && (
        <Modal open onClose={() => setOpen(false)} title={productName}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {options.map((item) => (
              <li key={item.variantId}>
                <ItemTile
                  item={item} name={item.option} showMedia={false} count={counts.get(item.variantId) ?? 0} onLess={onLess}
                  onPick={(picked) => {
                    onPick(picked);
                    // The first one: the choice is made. More of it can follow here.
                    if (!counts.get(picked.variantId)) setOpen(false);
                  }}
                />
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </div>
  );
}
