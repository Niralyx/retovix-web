import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isValidIso } from '@/utils/date';
import type { PaymentMethod, SalesQuery } from '../services/sales.service';
import { METHOD_LABELS } from '../utils/sales-text';

type Change = Partial<Record<'from' | 'to' | 'store' | 'cashier' | 'paid' | 'search' | 'page', string>>;

const NONE: Change = { from: '', to: '', store: '', cashier: '', paid: '' };

const isMethod = (value: string | null): value is PaymentMethod => value !== null && value in METHOD_LABELS;

/** Search, filters and page of the bills and returns. All of it is in the address, so it stays while a bill is open. */
export function useSaleFilter() {
  const [params, setParams] = useSearchParams();
  const [cleared, setCleared] = useState(0);
  const [from, to, method] = [params.get('from'), params.get('to'), params.get('paid')];
  const [branchId, cashierId] = [params.get('store'), params.get('cashier')];
  const query: SalesQuery = {
    search: params.get('search') ?? '', page: Math.max(1, Math.trunc(Number(params.get('page'))) || 1),
    ...(isValidIso(from) && isValidIso(to) && { from, to }), ...(branchId && { branchId }), ...(cashierId && { cashierId }), ...(isMethod(method) && { method }),
  };
  /** An empty text removes it. Another filter starts at the first page. */
  const change = (changes: Change) => setParams((old) => {
    const next = new URLSearchParams(old);
    for (const [key, value] of Object.entries({ page: '', ...changes })) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return next;
  }, { replace: true });
  return {
    query, change,
    /** How many filters are set. The days are one. */
    count: [query.from, branchId, cashierId, query.method].filter(Boolean).length,
    clear: () => change(NONE),
    /** The search too. */
    clearAll: () => {
      change({ ...NONE, search: '' });
      setCleared(cleared + 1);
    },
    /** `key` of the search field: it starts again, empty. */
    cleared,
  };
}
export type SaleFilter = ReturnType<typeof useSaleFilter>;
