import { api, type ApiAnswer } from '@/services/api';

/** A variant with what its label shows. */
export interface LabelItem {
  variantId: string;
  name: string;
  sku: string;
  /** EAN, UPC or ISBN. Empty without one. */
  barcode: string;
  unit: string;
  /** More than 0: sold by weight or length. */
  decimals: number;
  price: number | null;
  mrp: number | null;
  /** Null: its stock is not tracked. */
  onHand: number | null;
}

/** Labels of the open business. */
export const labelsService = {
  search: async (search: string, signal?: AbortSignal) => (await api.get<ApiAnswer<LabelItem[]>>('/tenant/item-labels', { query: { search }, signal })).data,
  /** All variants of one item. */
  ofItem: async (itemId: string, signal?: AbortSignal) => (await api.get<ApiAnswer<LabelItem[]>>('/tenant/item-labels', { query: { itemId }, signal })).data,
  /** For those without a barcode. It is saved with the item. */
  makeBarcodes: async (variantIds: string[]) => (await api.post<ApiAnswer<LabelItem[]>>('/tenant/item-labels/barcodes', { variantIds })).data,
};
