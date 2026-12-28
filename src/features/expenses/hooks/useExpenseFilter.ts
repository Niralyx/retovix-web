import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isValidIso } from '@/utils/date';
import type { ExpensesQuery, ExpenseStatus } from '../services/expenses.service';
import { STATUSES } from '../utils/expense-text';

type Change = Partial<Record<'from' | 'to' | 'category' | 'status' | 'store' | 'search' | 'page' | 'new', string>>;

const NONE: Change = { from: '', to: '', category: '', status: '', store: '' };
const isStatus = (value: string | null): value is ExpenseStatus => value !== null && value in STATUSES;

/** Search, filters and page of the expenses. All of it is in the address, so it stays while one is open. `?new=1` shows the form. */
export function useExpenseFilter() {
  const [params, setParams] = useSearchParams();
  const [cleared, setCleared] = useState(0);
  const [from, to, status] = [params.get('from'), params.get('to'), params.get('status')];
  const [categoryId, branchId] = [params.get('category'), params.get('store')];
  const query: ExpensesQuery = {
    search: params.get('search') ?? '', page: Math.max(1, Math.trunc(Number(params.get('page'))) || 1),
    ...(isValidIso(from) && isValidIso(to) && { from, to }), ...(categoryId && { categoryId }), ...(branchId && { branchId }), ...(isStatus(status) && { status }),
  };
  /** An empty text removes it. */
  const set = (changes: Change) => setParams((old) => {
    const next = new URLSearchParams(old);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return next;
  }, { replace: true });
  /** Another filter starts at the first page. */
  const change = (changes: Change) => set({ page: '', ...changes });
  const kept = new URLSearchParams(params);
  kept.delete('new');
  return {
    query, change,
    /** The list as it is, for links to one expense. */
    address: kept.toString(),
    adding: params.has('new'), setAdding: (open: boolean) => set({ new: open ? '1' : '' }),
    /** How many filters are set. The days are one. */
    count: [query.from, categoryId, branchId, query.status].filter(Boolean).length,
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
export type ExpenseFilterState = ReturnType<typeof useExpenseFilter>;
