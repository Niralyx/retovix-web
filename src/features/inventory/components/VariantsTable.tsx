import { CurrencyInput, Input } from '@/components/ui/fields';
import type { ItemVariant } from '../types/item.types';
import { emptyVariant } from '../utils/variants';

interface VariantsTableProps {
  names: string[];
  value: Record<string, ItemVariant>;
  onChange: (value: Record<string, ItemVariant>) => void;
  currency: string;
  forSale: boolean;
  forPurchase: boolean;
  error?: string | undefined;
}

const cell = 'p-2 text-start align-top';

export function VariantsTable({ names, value, onChange, currency, forSale, forPurchase, error }: VariantsTableProps) {
  const set = (name: string, change: Partial<ItemVariant>) => onChange({ ...value, [name]: { ...emptyVariant, ...value[name], ...change } });
  return (
    <div className="flex flex-col gap-2">
      {/* Relative, so that the hidden labels scroll with the table and do not widen the page. */}
      <div className="relative scrollbar-slim overflow-x-auto rounded-md border border-line">
        <table className="w-full min-w-2xl text-sm">
          <caption className="sr-only">Variants</caption>
          <thead className="text-xs text-muted">
            <tr>
              <th scope="col" className={cell}>Variant</th>
              <th scope="col" className={cell}>SKU</th>
              {forSale && <th scope="col" className={cell}>Selling price</th>}
              {forPurchase && <th scope="col" className={cell}>Cost price</th>}
            </tr>
          </thead>
          <tbody>
            {names.map((name) => {
              const { sku, sellingPrice, costPrice } = value[name] ?? emptyVariant;
              return (
                <tr key={name} className="border-t border-line">
                  <th scope="row" className="p-2 py-4 text-start font-medium">{name}</th>
                  <td className={cell}><Input label={`SKU of ${name}`} placeholder="e.g. SHIRT-S" hideLabel maxLength={60} value={sku} onChange={(event) => set(name, { sku: event.target.value })} /></td>
                  {forSale && <td className={cell}><CurrencyInput label={`Selling price of ${name}`} hideLabel currency={currency} placeholder="Same as item" value={sellingPrice} onChange={(price) => set(name, { sellingPrice: price })} /></td>}
                  {forPurchase && <td className={cell}><CurrencyInput label={`Cost price of ${name}`} hideLabel currency={currency} placeholder="Same as item" value={costPrice} onChange={(price) => set(name, { costPrice: price })} /></td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}
