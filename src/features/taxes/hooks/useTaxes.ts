import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { taxesService, type GstSettings, type TaxRates } from '../services/taxes.service';

const taxKeys = { rates: ['taxes', 'rates'] as const, gst: ['taxes', 'gst'] as const };

export function useTaxRates() {
  return useQuery({ queryKey: taxKeys.rates, queryFn: ({ signal }) => taxesService.rates(signal) });
}

/** `useChangeTaxRates().mutate(() => taxesService.remove(id))` */
export function useChangeTaxRates() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<TaxRates>) => change(),
    onSuccess: (saved) => client.setQueryData(taxKeys.rates, saved),
  });
}

export function useGstSettings() {
  return useQuery({ queryKey: taxKeys.gst, queryFn: ({ signal }) => taxesService.gst(signal) });
}

export function useSaveGstSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: GstSettings) => taxesService.saveGst(input),
    onSuccess: (saved) => {
      client.setQueryData(taxKeys.gst, saved);
      // Not registered switches the default tax off, and saving finishes step 2 of the setup.
      for (const queryKey of [taxKeys.rates, ['onboarding'], ['organizations']]) void client.invalidateQueries({ queryKey });
    },
  });
}
