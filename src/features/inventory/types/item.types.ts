import type { Measure } from '@/components/ui/fields';

/** Chosen now, or already saved with the item. */
export type ItemImage = File | { id: string };

export interface ItemImages {
  front: ItemImage | null;
  rear: ItemImage | null;
  others: ItemImage[];
}

export interface ItemAttribute {
  name: string;
  options: string[];
}

/** An empty price means: the price of the item. */
export interface ItemVariant {
  sku: string;
  sellingPrice: number | null;
  costPrice: number | null;
}

export type IdentifierType = 'ean' | 'upc' | 'isbn' | 'mpn';

export interface ItemFormValues {
  name: string;
  kind: 'goods' | 'service' | null;
  category: string | null;
  brand: string | null;
  manufacturer: string | null;
  images: ItemImages;
  structure: 'single' | 'variants' | null;
  unit: string | null;
  sku: string;
  identifiers: Record<IdentifierType, string>;
  attributes: ItemAttribute[];
  /** By the name of the variant: "Red / Large". */
  variants: Record<string, ItemVariant>;
  description: string;
  forSale: boolean;
  sellingPrice: number | null;
  mrp: number | null;
  salesAccount: string | null;
  salesDescription: string;
  taxRateId: string | null;
  hsnCode: string;
  forPurchase: boolean;
  costPrice: number | null;
  purchaseAccount: string | null;
  purchaseDescription: string;
  vendor: string | null;
  tracked: boolean;
  inventoryAccount: string | null;
  valuation: string | null;
  reorderPoint: number | null;
  returnable: 'yes' | 'no' | null;
  dimensions: Measure;
  weight: Measure;
}
