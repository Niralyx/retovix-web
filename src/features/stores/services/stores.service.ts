import { api, type ApiAnswer } from '@/services/api';

/** What the form changes. An empty phone or GSTIN means: the one of the business. */
export interface StoreRequest {
  name: string;
  code: string;
  phone: string;
  street: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  taxNumber: string;
  /** "09:00" */
  openTime: string;
  closeTime: string;
  workingDays: string[];
}
export interface Store extends StoreRequest {
  id: string;
  active: boolean;
  /** How many items have stock there. */
  itemsInStock: number;
  /** It is in another state than its GSTIN. */
  wrongGstin: boolean;
}
/** Amounts in paise for the whole month or year, without tax. */
export interface StorePrice {
  /** Most open stores of the plan. Null: no limit. */
  maxStores: number | null;
  planName: string;
  billing: 'monthly' | 'yearly';
  status: 'active' | 'trialing' | 'trial_ended';
  trialEndsAt: string | null;
  currency: string;
  nowMinor: number;
  oneMoreMinor: number;
  oneLessMinor: number;
}
export interface Stores {
  stores: Store[];
  country: string;
  /** GSTIN of the business, empty without one. */
  taxNumber: string;
  price: StorePrice;
}

const data = async (answer: Promise<ApiAnswer<Stores>>) => (await answer).data;

/** Every change answers with the whole list. `priceMinor` is the new price that the person has accepted. */
export const storesService = {
  list: (signal?: AbortSignal) => data(api.get('/tenant/stores', { signal })),
  add: (store: StoreRequest, priceMinor: number) => data(api.post('/tenant/stores', { ...store, priceMinor })),
  update: (id: string, store: StoreRequest) => data(api.put(`/tenant/stores/${id}`, store)),
  close: (id: string) => data(api.patch(`/tenant/stores/${id}/status`, { active: false })),
  open: (id: string, priceMinor: number) => data(api.patch(`/tenant/stores/${id}/status`, { active: true, priceMinor })),
};
