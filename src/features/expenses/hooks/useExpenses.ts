import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { expensesService, type ExpensesQuery } from '../services/expenses.service';

const KEY = 'expenses';

/** Registers open and close all day, so the form asks again each time. */
export const useExpenseOptions = () => useQuery({ queryKey: [KEY, 'options'], queryFn: ({ signal }) => expensesService.options(signal), refetchOnMount: 'always' });

export const useExpenses = (query: ExpensesQuery) => useQuery({ queryKey: [KEY, 'list', query], queryFn: ({ signal }) => expensesService.list(query, signal), placeholderData: keepPreviousData });

export const useExpense = (id: string) => useQuery({ queryKey: [KEY, 'one', id], queryFn: ({ signal }) => expensesService.one(id, signal) });

export const useExpenseCategories = () => useQuery({ queryKey: [KEY, 'categories'], queryFn: ({ signal }) => expensesService.categories(signal), refetchOnMount: 'always' });

/** `useChangeExpenses().mutateAsync(() => expensesService.approve(id))` */
export function useChangeExpenses() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<unknown>) => change(),
    // After an error too: someone else may have been faster. Accounts and drawers have other balances now.
    onSettled: () => { for (const queryKey of [[KEY], ['accounts'], ['registers']]) void client.invalidateQueries({ queryKey }); },
  });
}
