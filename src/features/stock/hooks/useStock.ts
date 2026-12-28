import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { stockService, type Adjustment, type StockHistoryQuery } from '../services/stock.service';

const stockKeys = { all: ['stock'] as const, options: ['stock', 'options'] as const, list: (query: { search: string; page: number }) => ['stock', 'adjustments', query] as const, one: (id: string) => ['stock', 'adjustment', id] as const };

/** Stores, and today's date in the shop. */
export function useStockOptions() {
  return useQuery({ queryKey: stockKeys.options, queryFn: ({ signal }) => stockService.options(signal) });
}

export function useStockHistory(itemId: string, query: StockHistoryQuery) {
  return useQuery({ queryKey: [...stockKeys.all, 'history', itemId, query], queryFn: ({ signal }) => stockService.history(itemId, query, signal), placeholderData: keepPreviousData });
}

export function useAdjustments(query: { search: string; page: number }) {
  return useQuery({ queryKey: stockKeys.list(query), queryFn: ({ signal }) => stockService.adjustments(query, signal), placeholderData: keepPreviousData });
}

export function useAdjustment(id: string) {
  return useQuery({ queryKey: stockKeys.one(id), queryFn: ({ signal }) => stockService.adjustment(id, signal) });
}

/** `useChangeStock().mutateAsync(() => stockService.reverse(id))` */
export function useChangeStock() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<Adjustment>) => change(),
    onSuccess: () => {
      // The items show their stock, and the first adjustment finishes step 4 of the setup.
      for (const queryKey of [stockKeys.all, ['items'], ['onboarding'], ['organizations']]) void client.invalidateQueries({ queryKey });
    },
  });
}
