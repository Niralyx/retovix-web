import { Printer, Tag, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Printed } from '@/components/shared/receipt';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Alert } from '@/components/ui/alert';
import { Button, IconButton } from '@/components/ui/button';
import { Checkbox, Combobox, Dropdown, NumberInput } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { useMoney } from '@/features/onboarding';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { getErrorMessage } from '@/services/api-error';
import { Label, type LabelLook } from '../components/Label';
import { LabelPaper } from '../components/LabelPaper';
import { LABEL_SIZES } from '../data/label-sizes';
import { useLabelsOfItem, useMakeBarcodes } from '../hooks/useLabels';
import { labelsService, type LabelItem } from '../services/labels.service';
import { codeOf } from '../utils/label-code';

interface Line {
  item: LabelItem;
  count: number | null;
}
const MOST_LINES = 100;
const MOST_LABELS = 1000;
const PARTS = [{ id: 'shop', label: 'Shop name' }, { id: 'price', label: 'Price' }, { id: 'mrp', label: 'MRP' }] as const;
/** Pixels of a millimetre on the screen. */
const PIXELS = 96 / 25.4;
const cell = 'px-3 py-3 align-top first:ps-4 last:pe-4 first:md:ps-6 last:md:pe-6';

/** Price and barcode stickers for the shelf and for goods without a printed barcode. `?item=` starts with one item. */
export function LabelsPage() {
  const itemId = useSearchParams()[0].get('item');
  const start = useLabelsOfItem(itemId);
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Labels · ${appConfig.name}`}</title>
      <AsyncView data={itemId ? start.data : []} isLoading={start.isLoading} error={start.error && getErrorMessage(start.error)} onRetry={() => void start.refetch()} isEmpty={() => false}>
        {(items) => <Labels key={itemId} start={items} />}
      </AsyncView>
    </div>
  );
}

function Labels({ start }: { start: LabelItem[] }) {
  const { format } = useMoney();
  const shop = useCurrentOrganization()?.name ?? '';
  const [lines, setLines] = useState<Line[]>(() => start.slice(0, MOST_LINES).map((item) => ({ item, count: 1 })));
  const [sizeId, setSizeId] = useLocalStorage('labels.size', LABEL_SIZES[0].id);
  const [hidden, setHidden] = useLocalStorage('labels.hidden', '');
  const [first, setFirst] = useState(1);
  const [printing, setPrinting] = useState(false);
  const found = useRef(new Map<string, LabelItem>());
  const make = useMakeBarcodes();

  const size = LABEL_SIZES.find(({ id }) => id === sizeId) ?? LABEL_SIZES[0];
  const places = size.page.columns * size.page.rows;
  const shows = (part: string) => !hidden.split(',').includes(part);
  const look: LabelLook = { size, shop: shows('shop') ? shop : '', price: shows('price'), mrp: shows('mrp'), format };
  const total = lines.reduce((sum, { count }) => sum + (count ?? 0), 0);
  const unreadable = lines.filter(({ item }) => !codeOf(item, size));
  const canMake = unreadable.filter(({ item }) => !item.barcode).map(({ item }) => item.variantId);
  const [sample] = lines;

  useEffect(() => {
    if (!printing) return undefined;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done, { once: true });
    window.print();
    return () => window.removeEventListener('afterprint', done);
  }, [printing]);

  const setCount = (variantId: string, count: number | null) => setLines((old) => old.map((line) => (line.item.variantId === variantId ? { ...line, count } : line)));
  const inStock = ({ onHand }: LabelItem) => Math.min(MOST_LABELS, Math.max(0, Math.floor(onHand ?? 0)));
  const makeBarcodes = () => make.mutate(canMake, {
    onSuccess: (made) => {
      const byId = new Map(made.map((item) => [item.variantId, item]));
      setLines((old) => old.map((line) => ({ ...line, item: byId.get(line.item.variantId) ?? line.item })));
      toast.success(made.length === 1 ? 'The barcode is saved with the item.' : `${made.length} barcodes are saved with their items.`);
    },
    onError: (error) => void toast.error(getErrorMessage(error)),
  });
  const noteOf = (item: LabelItem) => {
    if (codeOf(item, size)) return item.barcode || item.sku;
    if (item.barcode) return 'Its barcode does not fit on this label';
    return item.sku ? 'Its SKU cannot be read on this label' : 'No barcode yet';
  };

  return (
    <>
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="me-auto text-lg font-semibold">Labels</h1>
        <Button leftIcon={Printer} disabled={total === 0 || total > MOST_LABELS} onClick={() => setPrinting(true)}>{total === 1 ? 'Print 1 Label' : `Print ${total} Labels`}</Button>
      </header>
      <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-4 py-5">
          <div className="flex flex-col gap-4 px-4 md:px-6">
            <Combobox
              label="Add an item" placeholder="Name, SKU or barcode" className="max-w-xl" value={null} disabled={lines.length >= MOST_LINES} emptyText="No active item found"
              loadOptions={async (search, signal) => {
                const items = await labelsService.search(search, signal);
                for (const item of items) found.current.set(item.variantId, item);
                return items.map(({ variantId, name, barcode, sku }) => ({ value: variantId, label: name, description: barcode || sku || 'No barcode yet', disabled: lines.some(({ item }) => item.variantId === variantId) }));
              }}
              onChange={(id) => {
                const item = found.current.get(id ?? '');
                if (item) setLines((old) => [...old, { item, count: 1 }]);
              }}
            />
            {total > MOST_LABELS && <Alert variant="error">{`Print at most ${MOST_LABELS} labels at once.`}</Alert>}
            {canMake.length > 0 && (
              <Alert variant="info" title={canMake.length === 1 ? '1 item has no barcode for this label' : `${canMake.length} items have no barcode for this label`}>
                <div className="flex flex-col items-start gap-3">
                  <p>Make a number for your shop. It is saved with the item, so that you can scan it when you bill.</p>
                  <Button variant="outline" size="sm" isLoading={make.isPending} onClick={makeBarcodes}>{canMake.length === 1 ? 'Make Barcode' : 'Make Barcodes'}</Button>
                </div>
              </Alert>
            )}
          </div>
          {lines.length === 0 ? <div className="px-4 md:px-6"><EmptyState icon={Tag} title="No labels yet" description="Add the items that need a price or barcode sticker." /></div> : (
            <table aria-label="Labels to print" className="w-full table-fixed border-t border-line text-sm">
              <thead className="border-b border-line text-xs text-muted">
                <tr><th scope="col" className={`${cell} text-start`}>Item</th><th scope="col" className={`${cell} hidden w-32 text-end md:table-cell`}>Price</th><th scope="col" className={`${cell} w-36 text-start md:w-44`}>Labels</th><th scope="col" className="w-14"><span className="sr-only">Remove</span></th></tr>
              </thead>
              <tbody>
                {lines.map(({ item, count }) => (
                  <tr key={item.variantId} className="border-b border-line">
                    <td className={cell}><p className="font-medium break-words">{item.name}</p><p className="mt-0.5 text-xs break-all text-muted">{noteOf(item)}</p></td>
                    <td className={`${cell} hidden text-end tabular-nums md:table-cell`}>{item.price === null ? 'No price' : format(item.price)}</td>
                    <td className={cell}>
                      <NumberInput label={`Labels of ${item.name}`} hideLabel placeholder="e.g. 10" min={0} max={MOST_LABELS} precision={0} value={count} onChange={(value) => setCount(item.variantId, value)} />
                      {inStock(item) > 0 && inStock(item) !== count && <Button variant="link" size="sm" className="px-0" onClick={() => setCount(item.variantId, inStock(item))}>{`As in stock: ${inStock(item)}`}</Button>}
                    </td>
                    <td className="py-3 pe-2 align-top"><IconButton icon={X} label={`Remove ${item.name}`} onClick={() => setLines((old) => old.filter((line) => line.item.variantId !== item.variantId))} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <section aria-label="Look of the labels" className="flex flex-col gap-5 border-line p-4 max-lg:border-t md:p-6 lg:border-s">
          <Dropdown label="Label size" options={LABEL_SIZES.map(({ id, name }) => ({ value: id, label: name }))} value={size.id} onChange={(id) => { if (id) { setSizeId(id); setFirst(1); } }} />
          {places > 1 && <NumberInput label="Start at label" placeholder="e.g. 1" helperText="For a sheet that is partly used. Counted from the top left, row by row." min={1} max={places} precision={0} value={first} onChange={(value) => setFirst(Math.min(places, Math.max(1, value ?? 1)))} />}
          <fieldset>
            <legend className="text-sm font-medium">Show on the label</legend>
            {PARTS.map(({ id, label }) => <Checkbox key={id} label={label} value={shows(id)} onChange={(on) => setHidden(PARTS.filter((part) => (part.id === id ? !on : !shows(part.id))).map((part) => part.id).join(','))} />)}
          </fieldset>
          {sample && (
            <div>
              <h2 className="text-sm font-medium">Preview</h2>
              <div className="mt-2 w-fit overflow-hidden rounded-md border border-line" style={{ zoom: Math.min(1.8, 270 / (size.width * PIXELS)) }}><Label item={sample.item} look={look} /></div>
            </div>
          )}
          <p className="text-sm text-muted">In the print window choose this paper size, a scale of 100% and no margins. Print one page on plain paper first.</p>
        </section>
      </div>
      {printing && <Printed><LabelPaper labels={lines.flatMap(({ item, count }) => Array.from({ length: count ?? 0 }, () => item))} look={look} first={places > 1 ? first : 1} /></Printed>}
    </>
  );
}
