import { api, type ApiAnswer } from '@/services/api';

export interface NamedRecord {
  id: string;
  name: string;
}
export type ItemList = 'categories' | 'brands' | 'manufacturers';
export type ItemOptions = Record<ItemList, NamedRecord[]> & { units: { code: string; name: string }[] };

/** With the number of items that use it, inactive ones too. */
export type NameInUse = NamedRecord & { items: number };
/** `decimals`: digits after the point that a quantity may have. */
export type UnitInUse = NameInUse & { decimals: number };
export type ItemSetup = Record<ItemList, NameInUse[]> & { units: UnitInUse[] };
export type UnitRequest = Pick<UnitInUse, 'name' | 'decimals'>;

export interface ItemRow {
  id: string;
  name: string;
  kind: 'goods' | 'service';
  active: boolean;
  /** Empty when the item has variants or no SKU. */
  sku: string;
  /** 0: the item has no variants. */
  variantsCount: number;
  category: string;
  unit: string;
  /** With variants the lowest one. */
  sellingPrice: number | null;
  costPrice: number | null;
  /** In all stores and variants. Null: its stock is not tracked. */
  onHand: number | null;
  /** For each variant. */
  reorderPoint: number | null;
  /** Variants at or below the reorder point; 1 for an item without variants that is low. */
  lowVariants: number;
  /** A data URL. */
  thumbnail: string | null;
}
export interface ItemPage {
  items: ItemRow[];
  total: number;
  page: number;
  pageSize: number;
}
export type ItemStatus = 'active' | 'inactive' | 'low' | 'all';
export interface ItemQuery {
  search: string;
  status: ItemStatus;
  page: number;
  pageSize?: number;
}

/** What the API needs for an item. */
export interface ItemRequest {
  name: string;
  kind: 'goods' | 'service';
  /** Names. New ones are added to their list. */
  category: string | null;
  brand: string | null;
  manufacturer: string | null;
  unit: string | null;
  description: string;
  /** IDs of uploaded pictures. */
  images: { front: string | null; rear: string | null; others: string[] };
  attributes: { name: string; options: string[] }[];
  variants: { options: string[]; sku: string; sellingPrice: number | null; costPrice: number | null }[];
  sku: string;
  identifiers: { ean: string; upc: string; isbn: string; mpn: string };
  forSale: boolean;
  sellingPrice: number | null;
  mrp: number | null;
  salesAccount: string;
  salesDescription: string;
  taxRateId: string | null;
  hsnCode: string;
  forPurchase: boolean;
  costPrice: number | null;
  purchaseAccount: string;
  purchaseDescription: string;
  tracked: boolean;
  inventoryAccount: string;
  valuation: string;
  reorderPoint: number | null;
  returnable: boolean;
  size: { length: number | null; width: number | null; height: number | null; unit: string; weight: number | null; weightUnit: string };
}

/** A saved item. */
export interface Item extends ItemRequest {
  id: string;
  active: boolean;
}

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;

/** Items of the open business. */
export const itemsService = {
  list: (query: ItemQuery, signal?: AbortSignal) => data(api.get<ApiAnswer<ItemPage>>('/tenant/items', { query: { ...query }, signal })),
  get: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<Item>>(`/tenant/items/${id}`, { signal })),
  update: (id: string, item: ItemRequest) => data(api.put<ApiAnswer<Item>>(`/tenant/items/${id}`, item)),
  /** `url` is a data URL. */
  image: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<{ id: string; url: string }>>(`/tenant/item-images/${id}`, { signal })),
  add: (item: ItemRequest) => data(api.post<ApiAnswer<NamedRecord>>('/tenant/items', item)),
  setActive: (id: string, active: boolean) => data(api.patch<ApiAnswer<NamedRecord>>(`/tenant/items/${id}/status`, { active })),
  remove: (id: string) => data(api.delete<ApiAnswer<null>>(`/tenant/items/${id}`)),
  options: (signal?: AbortSignal) => data(api.get<ApiAnswer<ItemOptions>>('/tenant/item-options', { signal })),
  /** Both answer with all lists. */
  addName: (list: ItemList, name: string) => data(api.post<ApiAnswer<ItemOptions>>(`/tenant/item-lists/${list}`, { name })),
  removeName: (list: ItemList, id: string) => data(api.delete<ApiAnswer<ItemOptions>>(`/tenant/item-lists/${list}/${id}`)),
  setup: (signal?: AbortSignal) => data(api.get<ApiAnswer<ItemSetup>>('/tenant/item-setup', { signal })),
  renameName: (list: ItemList, id: string, name: string) => data(api.put<ApiAnswer<ItemSetup>>(`/tenant/item-lists/${list}/${id}`, { name })),
  addUnit: (unit: UnitRequest) => data(api.post<ApiAnswer<ItemSetup>>('/tenant/units', unit)),
  changeUnit: (id: string, unit: UnitRequest) => data(api.put<ApiAnswer<ItemSetup>>(`/tenant/units/${id}`, unit)),
  removeUnit: (id: string) => data(api.delete<ApiAnswer<ItemSetup>>(`/tenant/units/${id}`)),
  addImage: async (image: Blob, thumbnail: Blob | null) => {
    const form = new FormData();
    form.set('image', image);
    if (thumbnail) form.set('thumbnail', thumbnail);
    return (await data(api.post<ApiAnswer<{ id: string }>>('/tenant/item-images', form, { timeoutMs: 120_000 }))).id;
  },
};
