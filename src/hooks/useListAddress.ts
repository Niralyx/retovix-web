import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isValidIso } from '@/utils/date';

/**
 * Search, days, page and other filters of a list. All of it is in the address, so it stays while one row is open.
 * `?new=1` shows the form. `filters` are the names of the others, such as "status".
 */
export function useListAddress<K extends string>(filters: readonly K[]) {
  type Change = Partial<Record<K | 'from' | 'to' | 'search' | 'page', string>>;
  const [params, setParams] = useSearchParams();
  const [cleared, setCleared] = useState(0);
  const [from, to] = [params.get('from'), params.get('to')];
  const days = isValidIso(from) && isValidIso(to) ? { from, to } : null;
  /** An empty text removes it. */
  const set = (changes: Record<string, string | undefined>) => setParams((old) => {
    const next = new URLSearchParams(old);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return next;
  }, { replace: true });
  /** Another filter starts at the first page. */
  const change = (changes: Change) => set({ page: '', ...changes });
  const none = Object.fromEntries(['from', 'to', ...filters].map((name) => [name, '']));
  const kept = new URLSearchParams(params);
  kept.delete('new');
  return {
    search: params.get('search') ?? '', page: Math.max(1, Math.trunc(Number(params.get('page'))) || 1), days,
    valueOf: (name: K) => params.get(name) ?? '',
    change,
    /** The list as it is, for links to one row. */
    address: kept.toString(),
    adding: params.has('new'), setAdding: (open: boolean) => set({ new: open ? '1' : '' }),
    clear: () => set({ page: '', ...none }),
    /** The search too. */
    clearAll: () => {
      set({ page: '', search: '', ...none });
      setCleared(cleared + 1);
    },
    /** `key` of the search field: it starts again, empty. */
    cleared,
  };
}
