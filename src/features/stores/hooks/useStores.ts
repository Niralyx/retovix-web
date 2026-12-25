import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/services/api-error';
import { storesService, type Stores } from '../services/stores.service';

const KEY = ['stores'] as const;

export function useStores() {
  return useQuery({ queryKey: KEY, queryFn: ({ signal }) => storesService.list(signal) });
}

/** `useChangeStores().mutateAsync(() => storesService.close(id))` */
export function useChangeStores() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<Stores>) => change(),
    onSuccess: (saved) => {
      client.setQueryData(KEY, saved);
      // Lists of stores to choose from, and the price of the plan.
      for (const queryKey of [['organizations'], ['registers'], ['stock'], ['staff'], ['reports'], ['items']]) void client.invalidateQueries({ queryKey });
    },
    // The next try shows the new price.
    onError: (error) => { if (error instanceof ApiError && error.code === 'PLAN_PRICE_CHANGED') void client.invalidateQueries({ queryKey: KEY }); },
  });
}
