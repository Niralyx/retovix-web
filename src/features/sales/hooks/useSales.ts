import { keepPreviousData, skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { salesService, type CheckoutRequest, type PosItemsQuery, type QuoteRequest, type SalesQuery } from '../services/sales.service';

const QUOTE_DELAY_MS = 150;

export const usePosStart = (sessionId: string) => useQuery({ queryKey: ['pos', 'start', sessionId], queryFn: ({ signal }) => salesService.start(sessionId, signal) });

export const usePosItems = (query: PosItemsQuery) => useQuery({ queryKey: ['pos', 'items', query], queryFn: ({ signal }) => salesService.items(query, signal), placeholderData: keepPreviousData });

/** The totals of the open bill. Waits a moment, so that quick changes ask only once; a newer bill cancels the older question. */
export function useQuote(request: QuoteRequest | null) {
  return useQuery({
    queryKey: ['pos', 'quote', request],
    queryFn: request ? async ({ signal }) => {
      await new Promise((resolve) => { setTimeout(resolve, QUOTE_DELAY_MS); });
      signal.throwIfAborted();
      return salesService.quote(request, signal);
    } : skipToken,
    ...(request && { placeholderData: keepPreviousData }),
    gcTime: 0,
  });
}

export function useCheckout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ request, billId }: { request: CheckoutRequest; billId: string }) => salesService.checkout(request, billId),
    onSuccess: () => {
      for (const queryKey of [['pos', 'items'], ['sales'], ['registers'], ['stock'], ['items']]) void client.invalidateQueries({ queryKey });
    },
    // A price or the stock is different now.
    onError: () => void client.invalidateQueries({ queryKey: ['pos'] }),
  });
}

export const useSales = (query: SalesQuery) => useQuery({ queryKey: ['sales', 'list', query], queryFn: ({ signal }) => salesService.list(query, signal), placeholderData: keepPreviousData });

export const useSale = (id: string) => useQuery({ queryKey: ['sales', 'one', id], queryFn: ({ signal }) => salesService.get(id, signal) });
