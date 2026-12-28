import { useWatch, type Control } from 'react-hook-form';
import { Preview } from '@/components/form';
import { Slip, SlipPart, SlipRow } from '@/components/shared/receipt';
import { FilePreview } from '@/components/ui/fields/upload/FilePreview';
import { appConfig } from '@/config/app.config';
import type { TaxRates } from '@/features/taxes/services/taxes.service';
import type { ItemFormValues } from '../types/item.types';
import { variantNames } from '../utils/variants';
import { itemInitials } from '@/features/sales/utils/category-color';
import { SavedPicture } from './SavedPicture';
import { TileFace } from './TileFace';

/** The item as the cashier and the customer will see it. */
export function ItemPreview({ control, currency, taxes }: { control: Control<ItemFormValues>; currency: string; taxes: TaxRates | null }) {
  const { name, kind, category, unit, images: { front, others }, forSale, sellingPrice, mrp, taxRateId, hsnCode, structure, attributes } = useWatch({ control }) as ItemFormValues;
  if (!forSale) return <p className="text-sm text-muted">This item is only bought, so it does not show up on the Sell page.</p>;
  const format = (amount: number) => new Intl.NumberFormat(appConfig.locale, { style: 'currency', currency }).format(amount);
  const title = name.trim() || 'Name of the item';
  const picture = front ?? others[0];
  const price = sellingPrice ?? 0;
  const rate = taxes?.rates.find(({ id }) => id === taxRateId)?.ratePercent ?? 0;
  const variants = kind === 'goods' && structure === 'variants' ? variantNames(attributes).length : 0;
  const total = taxes?.pricesIncludeTax ? price : price * (1 + rate / 100);
  return (
    <>
      <Preview title="On the Sell page">
        <div className="relative flex w-44 flex-col overflow-hidden rounded-md border border-line bg-surface">
          <TileFace
            category={category ?? undefined} name={title} price={format(price)} note={variants > 1 && <span className="text-xs text-muted">{variants} options</span>}
            monogram={!picture ? { letters: itemInitials(title) } : undefined}
            picture={picture && (picture instanceof File ? <FilePreview file={picture} alt="" className="size-full object-cover" /> : <SavedPicture id={picture.id} alt="" className="object-cover" />)}
          />
        </div>
      </Preview>
      <Preview title="On the bill">
        <Slip>
          <p className="font-medium break-words">{title}</p>
          <SlipRow name={`1 ${unit ?? ''} × ${format(price)}`} value={format(price)} />
          {(hsnCode || rate > 0) && <p className="text-muted">{[hsnCode && `HSN ${hsnCode}`, rate > 0 && `Tax ${rate}%`].filter(Boolean).join(' · ')}</p>}
          <SlipPart>
            {rate > 0 && <SlipRow name={taxes?.pricesIncludeTax ? 'Tax in the price' : 'Tax'} value={format(taxes?.pricesIncludeTax ? price - price / (1 + rate / 100) : total - price)} />}
            <SlipRow name="Total" value={format(total)} strong />
            {mrp !== null && sellingPrice !== null && mrp > sellingPrice && <p className="text-muted">{format(mrp - sellingPrice)} below the MRP</p>}
          </SlipPart>
        </Slip>
      </Preview>
    </>
  );
}
