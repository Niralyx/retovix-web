import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { moneyTransfersService, type TransfersQuery } from '../services/money-transfers.service';

const KEY = 'money-transfers';

/** Registers open and close all day, so the form asks again each time. */
export const useOpenRegisters = () => useQuery({ queryKey: [KEY, 'registers'], queryFn: ({ signal }) => moneyTransfersService.registers(signal), refetchOnMount: 'always' });

export const useTransfers = (query: TransfersQuery) => useQuery({ queryKey: [KEY, 'list', query], queryFn: ({ signal }) => moneyTransfersService.list(query, signal), placeholderData: keepPreviousData });

export const useTransfer = (id: string) => useQuery({ queryKey: [KEY, 'one', id], queryFn: ({ signal }) => moneyTransfersService.one(id, signal) });

/** `useChangeTransfers().mutateAsync(() => moneyTransfersService.reverse(id, reason))` */
export function useChangeTransfers() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<unknown>) => change(),
    // After an error too: someone else may have been faster. Accounts and drawers have other balances now.
    onSettled: () => { for (const queryKey of [[KEY], ['accounts'], ['registers']]) void client.invalidateQueries({ queryKey }); },
  });
}
