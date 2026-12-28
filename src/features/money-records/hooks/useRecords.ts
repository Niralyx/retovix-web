import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { RecordsQuery } from '../services/money-records.service';
import { useRecordKind } from './useRecordKind';

/** Registers open and close all day, so the form asks again each time. */
export function useRecordOptions() {
  const { id, service } = useRecordKind();
  return useQuery({ queryKey: [id, 'options'], queryFn: ({ signal }) => service.options(signal), refetchOnMount: 'always' });
}

export function useRecords(query: RecordsQuery) {
  const { id, service } = useRecordKind();
  return useQuery({ queryKey: [id, 'list', query], queryFn: ({ signal }) => service.list(query, signal), placeholderData: keepPreviousData });
}

export function useRecord(recordId: string) {
  const { id, service } = useRecordKind();
  return useQuery({ queryKey: [id, 'one', recordId], queryFn: ({ signal }) => service.one(recordId, signal) });
}

export function useCategories() {
  const { id, service } = useRecordKind();
  return useQuery({ queryKey: [id, 'categories'], queryFn: ({ signal }) => service.categories(signal), refetchOnMount: 'always' });
}

/** `useChangeRecords().mutateAsync(() => service.approve(id))` */
export function useChangeRecords() {
  const { id } = useRecordKind();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<unknown>) => change(),
    // After an error too: someone else may have been faster. Accounts and drawers have other balances now.
    onSettled: () => { for (const queryKey of [[id], ['accounts'], ['registers']]) void client.invalidateQueries({ queryKey }); },
  });
}
