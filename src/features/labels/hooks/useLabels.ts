import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { labelsService } from '../services/labels.service';

/** Null: nothing was chosen before. Never from the cache: the list starts with it. */
export const useLabelsOfItem = (itemId: string | null) => useQuery({ queryKey: ['labels', itemId], queryFn: itemId ? ({ signal }) => labelsService.ofItem(itemId, signal) : skipToken, gcTime: 0, staleTime: Infinity });

export function useMakeBarcodes() {
  const client = useQueryClient();
  return useMutation({ mutationFn: labelsService.makeBarcodes, onSuccess: () => { for (const queryKey of [['items'], ['item']]) void client.invalidateQueries({ queryKey }); } });
}
