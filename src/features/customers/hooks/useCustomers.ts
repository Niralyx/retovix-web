import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { customersService, type CustomerRequest, type CustomersQuery } from '../services/customers.service';

export const useCustomers = (query: CustomersQuery) => useQuery({ queryKey: ['customers', 'list', query], queryFn: ({ signal }) => customersService.list(query, signal), placeholderData: keepPreviousData });

export const useCustomer = (id: string) => useQuery({ queryKey: ['customers', 'one', id], queryFn: ({ signal }) => customersService.get(id, signal) });

/** Adds one, or changes the one with this id. */
export function useSaveCustomer(id?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (request: CustomerRequest) => (id ? customersService.update(id, request) : customersService.add(request)),
    onSuccess: () => client.invalidateQueries({ queryKey: ['customers'] }),
  });
}

export function useDeleteCustomer() {
  const client = useQueryClient();
  return useMutation({ mutationFn: (id: string) => customersService.remove(id), onSuccess: () => client.invalidateQueries({ queryKey: ['customers', 'list'] }) });
}
