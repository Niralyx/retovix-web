import { Plus, X } from 'lucide-react';
import { useRef } from 'react';
import { useFieldArray, useWatch, type Control, type UseFormSetValue } from 'react-hook-form';
import { FormField } from '@/components/form';
import { Button, IconButton } from '@/components/ui/button';
import { Combobox, CurrencyInput, NumberInput } from '@/components/ui/fields';
import { reasonOf } from '../data/reasons';
import { stockService, type AdjustmentReason, type StockRow } from '../services/stock.service';

export interface AdjustmentLine {
  variantId: string | null;
  /** What the server said about the chosen item. */
  item: StockRow | null;
  quantity: number | null;
  unitCost: number | null;
}
export interface AdjustmentValues {
  branchId: string | null;
  date: string | null;
  reason: AdjustmentReason | null;
  reference: string;
  note: string;
  lines: AdjustmentLine[];
}
export const emptyLine: AdjustmentLine = { variantId: null, item: null, quantity: null, unitCost: null };
const MAX_LINES = 100;

/** 0.1 + 0.2 must be 0.3. */
const round = (quantity: number) => Math.round(quantity * 1000) / 1000;
const cell = 'p-2 text-start align-top';

interface AdjustmentLinesProps {
  control: Control<AdjustmentValues>;
  setValue: UseFormSetValue<AdjustmentValues>;
  currency: string;
}

/** The items of an adjustment. The new quantity and the change follow each other: people count, or know the difference. */
export function AdjustmentLines({ control, setValue, currency }: AdjustmentLinesProps) {
  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });
  return (
    <section aria-labelledby="adjustment-items" className="flex flex-col items-start gap-3">
      <h2 id="adjustment-items" className="text-base font-medium">Items</h2>
      {/* Relative, so that the hidden labels scroll with the table and do not widen the page. */}
      <div className="relative scrollbar-slim w-full overflow-x-auto rounded-md border border-line">
        <table className="w-full min-w-4xl table-fixed text-sm">
          <caption className="sr-only">Items to adjust</caption>
          <thead className="bg-page text-xs text-muted uppercase">
            <tr>
              <th scope="col" className={cell}>Item</th><th scope="col" className={`${cell} w-32 text-end`}>In stock</th><th scope="col" className={`${cell} w-36`}>New quantity</th>
              <th scope="col" className={`${cell} w-36`}>Change</th><th scope="col" className={`${cell} w-40`}>Cost price</th><th scope="col" className="w-12"><span className="sr-only">Remove</span></th>
            </tr>
          </thead>
          <tbody>
            {fields.map((field, index) => <Line key={field.id} index={index} control={control} setValue={setValue} currency={currency} onRemove={fields.length > 1 ? () => remove(index) : undefined} />)}
          </tbody>
        </table>
      </div>
      <Button variant="outline" size="sm" leftIcon={Plus} disabled={fields.length >= MAX_LINES} onClick={() => append(emptyLine)}>Add another item</Button>
    </section>
  );
}

function Line({ index, control, setValue, currency, onRemove }: AdjustmentLinesProps & { index: number; onRemove: (() => void) | undefined }) {
  const name = `lines.${index}` as const;
  const [branchId, reason, lines] = useWatch({ control, name: ['branchId', 'reason', 'lines'] });
  const { item = null, quantity = null } = lines[index] ?? emptyLine;
  const found = useRef(new Map<string, StockRow>());
  const label = `item ${index + 1}`;
  const only = reasonOf(reason)?.only;
  const takesOut = quantity === null ? only === 'out' : quantity < 0;

  const choose = (variantId: string | null) => {
    const chosen = found.current.get(variantId ?? '') ?? null;
    setValue(`${name}.item`, chosen);
    setValue(`${name}.quantity`, null);
    setValue(`${name}.unitCost`, chosen?.unitCost ?? null);
  };

  return (
    <tr className="border-t border-line">
      <td className={cell}>
        <FormField
          control={control} name={`${name}.variantId`} rules={{ validate: (value) => (value ? true : 'Select an item') }}
          render={({ onChange, ...field }) => (
            <Combobox
              {...field} label={`Name of ${label}`} hideLabel placeholder="Select an item" disabled={!branchId}
              selectedOptions={item ? [{ value: item.variantId, label: item.name }] : []} emptyText="No item with stock tracking found"
              loadOptions={async (search, signal) => {
                const rows = await stockService.search(branchId ?? '', search, signal);
                for (const row of rows) found.current.set(row.variantId, row);
                return rows.map(({ variantId, name: title, sku, onHand, unit }) => ({
                  value: variantId, label: title, description: [sku, `${onHand} ${unit} in stock`].filter(Boolean).join(' · '),
                  disabled: lines.some((line, i) => i !== index && line.variantId === variantId),
                }));
              }}
              onChange={(value) => {
                onChange(value);
                choose(value);
              }}
              {...(item?.sku && { helperText: `SKU: ${item.sku}` })}
            />
          )}
        />
      </td>
      <td className="p-2 py-4 text-end align-top tabular-nums">{item && `${item.onHand} ${item.unit}`}</td>
      <td className={cell}>
        <NumberInput
          label={`New quantity of ${label}`} hideLabel hideStepper min={0} precision={item?.decimals ?? 3} disabled={!item}
          value={item && quantity !== null ? round(item.onHand + quantity) : null}
          onChange={(value) => setValue(`${name}.quantity`, value === null || !item ? null : round(value - item.onHand), { shouldDirty: true, shouldValidate: true })}
        />
      </td>
      <td className={cell}>
        <FormField
          control={control} name={`${name}.quantity`}
          rules={{
            validate: (value) => {
              if (!item) return true;
              if (!value) return 'Enter the quantity';
              if (value < 0 && only === 'in') return 'This reason can only add stock';
              if (value > 0 && only === 'out') return `Write -${value} to take out`;
              return round(item.onHand + value) >= 0 || (item.onHand ? `Only ${item.onHand} in stock` : 'There is no stock to take out');
            },
          }}
          render={(field) => <NumberInput {...field} label={`Change of ${label}`} hideLabel hideStepper placeholder={only === 'out' ? 'e.g. -2' : only === 'in' ? 'e.g. 10' : 'e.g. 10 or -2'} precision={item?.decimals ?? 3} disabled={!item} />}
        />
      </td>
      <td className={cell}>
        {item && takesOut ? <p className="py-2 text-xs text-muted">Leaves at its average cost</p> : (
          <FormField
            control={control} name={`${name}.unitCost`} rules={{ validate: (value) => !item || value !== null || 'Enter the cost price' }}
            render={(field) => <CurrencyInput {...field} label={`Cost price of ${label}`} hideLabel hideStepper min={0} currency={currency} disabled={!item} />}
          />
        )}
      </td>
      <td className="p-2 align-top">{onRemove && <IconButton icon={X} label={`Remove ${label}`} onClick={onRemove} />}</td>
    </tr>
  );
}
