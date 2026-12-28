import { ListFilter } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DateRangePicker, Dropdown } from '@/components/ui/fields';
import { presetsOf } from '@/features/reports/utils/presets';
import { cn } from '@/lib/cn';
import type { SaleFilter } from '../hooks/useSaleFilter';
import { useSaleFilters } from '../hooks/useSales';
import { METHOD_LABELS } from '../utils/sales-text';

const field = 'min-w-0 flex-1 basis-36 @2xl:max-w-48';
const all = (label: string) => ({ value: '', label });

/** Days, store, cashier and payment above a list of bills or returns. Phones open them with a button. */
export function SaleFilters({ filter: { query, change, count, clear }, paidLabel }: { filter: SaleFilter; paidLabel: string }) {
  const { stores = [], cashiers = [], today } = useSaleFilters().data ?? {};
  const [open, setOpen] = useState(count > 0);
  return (
    <div className="border-b border-line px-4 py-3 md:px-6">
      <Button variant="outline" size="sm" leftIcon={ListFilter} aria-expanded={open} aria-controls="sale-filters" className="md:hidden" onClick={() => setOpen(!open)}>Filters{count > 0 && ` (${count})`}</Button>
      <div id="sale-filters" className={cn('flex-wrap items-center gap-3 max-md:mt-3 md:flex', open ? 'flex' : 'hidden')}>
        <DateRangePicker
          label="Days" hideLabel placeholder="Any day" className="min-w-0 basis-full @2xl:max-w-72" clearable {...(today && { max: today, presets: presetsOf(today) })}
          value={{ start: query.from ?? null, end: query.to ?? null }} onChange={({ start, end }) => change({ from: start ?? '', to: end ?? '' })}
        />
        {stores.length > 1 && (
          <Dropdown label="Store" hideLabel placeholder="Every store" className={field} value={query.branchId ?? ''} options={[all('Every store'), ...stores.map(({ id, name }) => ({ value: id, label: name }))]} onChange={(store) => change({ store: store ?? '' })} />
        )}
        {cashiers.length > 1 && (
          <Dropdown label="Cashier" hideLabel placeholder="Every cashier" className={field} value={query.cashierId ?? ''} options={[all('Every cashier'), ...cashiers.map(({ id, name }) => ({ value: id, label: name }))]} onChange={(cashier) => change({ cashier: cashier ?? '' })} />
        )}
        <Dropdown label={paidLabel} hideLabel placeholder="Every payment" className={field} value={query.method ?? ''} options={[all('Every payment'), ...Object.entries(METHOD_LABELS).map(([value, label]) => ({ value, label }))]} onChange={(paid) => change({ paid: paid ?? '' })} />
        {count > 0 && <Button variant="ghost" size="sm" onClick={clear}>Clear</Button>}
      </div>
    </div>
  );
}
