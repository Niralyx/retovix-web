import type { ItemAttribute, ItemVariant } from '../types/item.types';

export const MAX_VARIANTS = 100;
export const emptyVariant: ItemVariant = { sku: '', sellingPrice: null, costPrice: null };

/** Every combination of the options: Red / S, Red / M, Blue / S, Blue / M. */
export function variantRows(attributes: ItemAttribute[]): string[][] {
  const filled = attributes.filter(({ options }) => options.length > 0);
  if (!filled.length) return [];
  return filled.reduce<string[][]>((rows, { options }) => rows.flatMap((row) => options.map((option) => [...row, option])), [[]]);
}

/** "Red / S" */
export const variantNames = (attributes: ItemAttribute[]): string[] => variantRows(attributes).map((row) => row.join(' / '));

/** Two variants with one SKU could not be told apart at the counter. */
export function repeatedSku(names: string[], variants: Record<string, ItemVariant>): string | undefined {
  const seen = new Set<string>();
  for (const name of names) {
    const sku = variants[name]?.sku.trim().toLowerCase();
    if (sku && seen.has(sku)) return variants[name]?.sku.trim();
    if (sku) seen.add(sku);
  }
  return undefined;
}
