import { keepPreviousData, skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { salesService, type BillingSettings, type CheckoutRequest, type HoldRequest, type PosItemsQuery, type QuoteRequest, type ReturnLine, type ReturnRequest, type SalesQuery } from '../services/sales.service';

const QUOTE_DELAY_MS = 150;

export const usePosStart = (sessionId: string) => useQuery({ queryKey: ['pos', 'start', sessionId], queryFn: ({ signal }) => salesService.start(sessionId, signal) });

export const usePosItems = (query: PosItemsQuery) => useQuery({ queryKey: ['pos', 'items', query], queryFn: ({ signal }) => salesService.items(query, signal), placeholderData: keepPreviousData });

/** Totals from the server. Waits a moment, so that quick changes ask only once; a newer question cancels the older one. */
function useTotals<R, T>(queryKey: readonly unknown[], request: R | null, ask: (request: R, signal: AbortSignal) => Promise<T>) {
  return useQuery({
    queryKey: [...queryKey, request],
    queryFn: request ? async ({ signal }) => {
      await new Promise((resolve) => { setTimeout(resolve, QUOTE_DELAY_MS); });
      signal.throwIfAborted();
      return ask(request, signal);
    } : skipToken,
    ...(request && { placeholderData: keepPreviousData }),
    gcTime: 0,
  });
}

/** Of the open bill. */
export const useQuote = (request: QuoteRequest | null) => useTotals(['pos', 'quote'], request, (bill, signal) => salesService.quote(bill, signal));

/** Of what comes back of a bill. */
export const useReturnQuote = (saleId: string, lines: ReturnLine[] | null) => useTotals(['sales', 'return-quote', saleId], lines, (back, signal) => salesService.quoteReturn(saleId, back, signal));

export function useCheckout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ request, billId }: { request: CheckoutRequest; billId: string }) => salesService.checkout(request, billId),
    onSuccess: (sale) => {
      client.setQueryData(['sales', 'one', sale.id], sale);
      for (const queryKey of [['pos', 'items'], ['sales'], ['customers'], ['registers'], ['stock'], ['items']]) void client.invalidateQueries({ queryKey });
    },
    // A price or the stock is different now.
    onError: () => void client.invalidateQueries({ queryKey: ['pos'] }),
  });
}

/** The bills on hold of the store of this register. */
export const useHeldBills = (sessionId: string) => useQuery({ queryKey: ['pos', 'held', sessionId], queryFn: ({ signal }) => salesService.held(sessionId, signal) });

function useChangeHeld<V, T>(mutationFn: (values: V) => Promise<T>) {
  const client = useQueryClient();
  // After an error too: another cashier may have been faster.
  return useMutation({ mutationFn, onSettled: () => client.invalidateQueries({ queryKey: ['pos', 'held'] }) });
}
export const useHoldBill = () => useChangeHeld(({ request, billId }: { request: HoldRequest; billId: string }) => salesService.hold(request, billId));
export const useResumeBill = () => useChangeHeld(({ id, requestId }: { id: string; requestId: string }) => salesService.resume(id, requestId));
export const useDeleteHeldBill = () => useChangeHeld((id: string) => salesService.deleteHeld(id));

export const useBillingSettings = () => useQuery({ queryKey: ['billing-settings'], queryFn: ({ signal }) => salesService.settings(signal) });

export function useSaveBillingSettings() {
  const client = useQueryClient();
  return useMutation({ mutationFn: (settings: BillingSettings) => salesService.saveSettings(settings), onSuccess: (saved) => {
      client.setQueryData(['billing-settings'], saved);
      // Saving them is a step of the setup.
      void client.invalidateQueries({ queryKey: ['onboarding'] });
      void client.invalidateQueries({ queryKey: ['organizations'] });
    } });
}

/** What the bills and returns can be limited to. */
export const useSaleFilters = () => useQuery({ queryKey: ['sales', 'filters'], queryFn: ({ signal }) => salesService.filters(signal) });

export const useSales = (query: SalesQuery) => useQuery({ queryKey: ['sales', 'list', query], queryFn: ({ signal }) => salesService.list(query, signal), placeholderData: keepPreviousData });

export const useSale = (id: string) => useQuery({ queryKey: ['sales', 'one', id], queryFn: ({ signal }) => salesService.get(id, signal) });

export function useCancelSale(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) => salesService.cancel(id, reason),
    // After an error too: something came back, or the register was closed.
    onSettled: () => {
      for (const queryKey of [['sales'], ['customers'], ['pos', 'items'], ['registers'], ['stock'], ['items']]) void client.invalidateQueries({ queryKey });
    },
  });
}

export function useSaveReturn(saleId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ request, requestId }: { request: ReturnRequest; requestId: string }) => salesService.saveReturn(saleId, request, requestId),
    // After an error too: another cashier may have been faster.
    onSettled: () => {
      for (const queryKey of [['sales'], ['customers'], ['returns'], ['pos', 'items'], ['registers'], ['stock'], ['items']]) void client.invalidateQueries({ queryKey });
    },
  });
}

export const useSaleReturns = (query: SalesQuery) => useQuery({ queryKey: ['returns', 'list', query], queryFn: ({ signal }) => salesService.returns(query, signal), placeholderData: keepPreviousData });

export const useSaleReturn = (id: string) => useQuery({ queryKey: ['returns', 'one', id], queryFn: ({ signal }) => salesService.getReturn(id, signal) });
