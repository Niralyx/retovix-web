import { ListFilter } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DateRangePicker, Dropdown } from '@/components/ui/fields';
import { presetsOf } from '@/features/reports/utils/presets';
import { cn } from '@/lib/cn';
import type { ExpenseFilterState } from '../hooks/useExpenseFilter';
import type { ExpenseOptions } from '../services/expenses.service';
import { STATUSES } from '../utils/expense-text';

const field = 'min-w-0 flex-1 basis-36 @2xl:max-w-48';
const all = (label: string) => ({ value: '', label });
const named = (list: { id: string; name: string }[]) => list.map(({ id, name }) => ({ value: id, label: name }));

/** Days, category, status and store. They work at once. Phones open them with a button. */
export function ExpenseFilters({ filter: { query, change, count, clear }, options: { today, categories, stores } }: { filter: ExpenseFilterState; options: ExpenseOptions }) {
  const [open, setOpen] = useState(count > 0);
  return (
    <div className="border-b border-line px-4 py-3 md:px-6">
      <Button variant="outline" size="sm" leftIcon={ListFilter} aria-expanded={open} aria-controls="expense-filters" className="md:hidden" onClick={() => setOpen(!open)}>Filters{count > 0 && ` (${count})`}</Button>
      <div id="expense-filters" className={cn('flex-wrap items-center gap-3 max-md:mt-3 md:flex', open ? 'flex' : 'hidden')}>
        <DateRangePicker
          label="Days" hideLabel placeholder="Any day" className="min-w-0 basis-full @2xl:max-w-72" clearable max={today} presets={presetsOf(today)}
          value={{ start: query.from ?? null, end: query.to ?? null }} onChange={({ start, end }) => change({ from: start ?? '', to: end ?? '' })}
        />
        <Dropdown label="Category" hideLabel placeholder="Every category" className={field} value={query.categoryId ?? ''} options={[all('Every category'), ...named(categories)]} onChange={(category) => change({ category: category ?? '' })} />
        <Dropdown label="Status" hideLabel placeholder="Every status" className={field} value={query.status ?? ''} options={[all('Every status'), ...Object.entries(STATUSES).map(([value, { label }]) => ({ value, label }))]} onChange={(status) => change({ status: status ?? '' })} />
        {stores.length > 1 && <Dropdown label="Store" hideLabel placeholder="Every store" className={field} value={query.branchId ?? ''} options={[all('Every store'), ...named(stores)]} onChange={(store) => change({ store: store ?? '' })} />}
        {count > 0 && <Button variant="ghost" size="sm" onClick={clear}>Clear</Button>}
      </div>
    </div>
  );
}
