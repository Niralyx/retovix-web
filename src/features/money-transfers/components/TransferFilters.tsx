import { ListFilter } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { DateRangePicker, Dropdown } from '@/components/ui/fields';
import type { Account } from '@/features/accounts/services/accounts.service';
import { presetsOf } from '@/features/reports/utils/presets';
import { cn } from '@/lib/cn';
import type { TransferFilterState } from '../hooks/useTransferFilter';
import { KINDS } from '../utils/transfer-text';

const field = 'min-w-0 flex-1 basis-36 @2xl:max-w-48';
const all = (label: string) => ({ value: '', label });

/** Days, kind and account. They work at once. Phones open them with a button. */
export function TransferFilters({ filter: { query, change, count, clear }, accounts, today }: { filter: TransferFilterState; accounts: Account[]; today: string }) {
  const [open, setOpen] = useState(count > 0);
  return (
    <div className="border-b border-line px-4 py-3 md:px-6">
      <Button variant="outline" size="sm" leftIcon={ListFilter} aria-expanded={open} aria-controls="transfer-filters" className="md:hidden" onClick={() => setOpen(!open)}>Filters{count > 0 && ` (${count})`}</Button>
      <div id="transfer-filters" className={cn('flex-wrap items-center gap-3 max-md:mt-3 md:flex', open ? 'flex' : 'hidden')}>
        <DateRangePicker
          label="Days" hideLabel placeholder="Any day" className="min-w-0 basis-full @2xl:max-w-72" clearable max={today} presets={presetsOf(today)}
          value={{ start: query.from ?? null, end: query.to ?? null }} onChange={({ start, end }) => change({ from: start ?? '', to: end ?? '' })}
        />
        <Dropdown label="Kind" hideLabel placeholder="Every kind" className={field} value={query.kind ?? ''} options={[all('Every kind'), ...Object.entries(KINDS).map(([value, label]) => ({ value, label }))]} onChange={(kind) => change({ kind: kind ?? '' })} />
        <Dropdown label="Account" hideLabel placeholder="Every account" className={field} value={query.accountId ?? ''} options={[all('Every account'), ...accounts.map(({ id, name }) => ({ value: id, label: name }))]} onChange={(account) => change({ account: account ?? '' })} />
        {count > 0 && <Button variant="ghost" size="sm" onClick={clear}>Clear</Button>}
      </div>
    </div>
  );
}
