import { keepPreviousData, skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { itemsService, type ItemOptions, type ItemQuery } from '../services/items.service';

const itemKeys = { all: ['items'] as const, list: (query: ItemQuery) => ['items', 'list', query] as const, options: ['item-options'] as const, setup: ['item-setup'] as const, one: (id: string | null) => ['item', id] as const, image: (id: string) => ['item-image', id] as const };

export function useItems(query: ItemQuery) {
  return useQuery({ queryKey: itemKeys.list(query), queryFn: ({ signal }) => itemsService.list(query, signal), placeholderData: keepPreviousData });
}

/** One item to change. Never from the cache: the form keeps what it starts with. */
export function useItem(id: string | null) {
  return useQuery({ queryKey: itemKeys.one(id), queryFn: id ? ({ signal }) => itemsService.get(id, signal) : skipToken, gcTime: 0, staleTime: Infinity });
}

/** One item to read, always with its latest changes. */
export function useItemDetails(id: string) {
  return useQuery({ queryKey: [...itemKeys.all, 'one', id], queryFn: ({ signal }) => itemsService.get(id, signal) });
}

/** A saved picture never changes; a new one gets a new ID. */
export function useItemImage(id: string) {
  return useQuery({ queryKey: itemKeys.image(id), queryFn: ({ signal }) => itemsService.image(id, signal), staleTime: Infinity });
}

/** Saves, changes or deletes an item: `useChangeItems().mutate(() => itemsService.remove(id))` */
export function useChangeItems() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<unknown>) => change(),
    onSuccess: () => {
      // A new item may add names, and the first one finishes step 3 of the setup.
      for (const queryKey of [itemKeys.all, itemKeys.options, itemKeys.setup, ['onboarding'], ['organizations']]) void client.invalidateQueries({ queryKey });
    },
  });
}

/** Categories, brands, manufacturers and units. */
export function useItemOptions() {
  return useQuery({ queryKey: itemKeys.options, queryFn: ({ signal }) => itemsService.options(signal) });
}

/** `useChangeItemOptions().mutateAsync(() => itemsService.addName('brands', name))` */
export function useChangeItemOptions() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<ItemOptions>) => change(),
    onSuccess: (saved) => {
      client.setQueryData(itemKeys.options, saved);
      void client.invalidateQueries({ queryKey: itemKeys.setup });
    },
  });
}

/** The same lists, with how many items use each name. */
export function useItemSetup() {
  return useQuery({ queryKey: itemKeys.setup, queryFn: ({ signal }) => itemsService.setup(signal) });
}

/** Changes one of the lists: `useChangeItemSetup().mutateAsync(() => itemsService.addUnit(unit))` */
export function useChangeItemSetup() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<unknown>) => change(),
    // Items, stock and the billing screen show these names. The dialog closes when the list is new.
    onSuccess: () => {
      for (const queryKey of [itemKeys.options, itemKeys.all, ['item'], ['stock'], ['pos', 'items']]) void client.invalidateQueries({ queryKey });
      return client.invalidateQueries({ queryKey: itemKeys.setup });
    },
  });
}
