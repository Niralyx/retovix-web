import { api, type ApiAnswer } from '@/services/api';

export interface TaxRate {
  id: string;
  name: string;
  ratePercent: number;
  active: boolean;
  isDefault: boolean;
}
export interface TaxRates {
  rates: TaxRate[];
  pricesIncludeTax: boolean;
}
export type TaxRateInput = Pick<TaxRate, 'name' | 'ratePercent'>;
export interface DefaultTaxInput {
  /** Null: no default tax. */
  taxRateId: string | null;
  pricesIncludeTax: boolean;
}
export interface GstSettings {
  registered: boolean;
  registrationType: string;
  gstin: string;
  legalName: string;
  tradeName: string;
  registeredOn: string | null;
}

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;

/** Of the open business. Every change of a rate answers with the whole list. */
export const taxesService = {
  rates: (signal?: AbortSignal) => data(api.get<ApiAnswer<TaxRates>>('/tenant/tax-rates', { signal })),
  add: (input: TaxRateInput) => data(api.post<ApiAnswer<TaxRates>>('/tenant/tax-rates', input)),
  change: (id: string, input: Partial<TaxRateInput & Pick<TaxRate, 'active'>>) => data(api.patch<ApiAnswer<TaxRates>>(`/tenant/tax-rates/${id}`, input)),
  remove: (id: string) => data(api.delete<ApiAnswer<TaxRates>>(`/tenant/tax-rates/${id}`)),
  saveDefault: (input: DefaultTaxInput) => data(api.put<ApiAnswer<TaxRates>>('/tenant/tax-rates/default', input)),
  gst: (signal?: AbortSignal) => data(api.get<ApiAnswer<GstSettings>>('/tenant/gst-settings', { signal })),
  saveGst: (input: GstSettings) => data(api.put<ApiAnswer<GstSettings>>('/tenant/gst-settings', input)),
};
