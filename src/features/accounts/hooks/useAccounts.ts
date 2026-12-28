import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { accountsService, type Accounts } from '../services/accounts.service';

const KEY = ['accounts'] as const;

/** Every bill changes the balances, so the page asks again each time it opens. */
export const useAccounts = () => useQuery({ queryKey: KEY, queryFn: ({ signal }) => accountsService.list(signal), refetchOnMount: 'always' });

/** `useChangeAccounts().mutateAsync(() => accountsService.remove(id))` */
export function useChangeAccounts() {
  const client = useQueryClient();
  return useMutation({ mutationFn: (change: () => Promise<Accounts>) => change(), onSuccess: (saved) => client.setQueryData(KEY, saved) });
}
