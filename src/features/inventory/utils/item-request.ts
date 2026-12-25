import { NO_TAX } from '../data/options';
import type { Item, ItemRequest } from '../services/items.service';
import type { ItemFormValues } from '../types/item.types';
import { emptyVariant, variantRows } from './variants';

/** The filled in form as the API takes it. The pictures are uploaded before. */
export function toItemRequest(values: ItemFormValues, images: ItemRequest['images']): ItemRequest {
  const {
    name, category, brand, manufacturer, unit, description, sku, identifiers, forSale, sellingPrice, mrp, salesDescription, hsnCode,
    forPurchase, costPrice, purchaseDescription, tracked, reorderPoint, dimensions, weight,
  } = values;
  const kind = values.kind ?? 'goods';
  const withVariants = kind === 'goods' && values.structure === 'variants';
  const attributes = withVariants ? values.attributes.map((attribute) => ({ name: attribute.name.trim(), options: attribute.options })) : [];
  const [length = null, width = null, height = null] = dimensions.values;
  return {
    name, kind, category, brand, manufacturer, unit, description, images, sku, identifiers, attributes,
    variants: withVariants ? variantRows(values.attributes).map((options) => ({ options, ...emptyVariant, ...values.variants[options.join(' / ')] })) : [],
    // Hidden fields keep what was typed; the API gets only what the form shows.
    forSale, sellingPrice: forSale ? sellingPrice : null, mrp: forSale ? mrp : null, salesAccount: values.salesAccount ?? '', salesDescription,
    taxRateId: !forSale || values.taxRateId === NO_TAX ? null : values.taxRateId, hsnCode,
    forPurchase, costPrice: forPurchase ? costPrice : null, purchaseAccount: values.purchaseAccount ?? '', purchaseDescription,
    tracked, inventoryAccount: values.inventoryAccount ?? '', valuation: values.valuation ?? 'fifo', reorderPoint, returnable: values.returnable === 'yes',
    size: { length, width, height, unit: dimensions.unit, weight: weight.values[0] ?? null, weightUnit: weight.unit },
  };
}

/** A saved item as the form shows it. */
export function toItemValues(item: Item): ItemFormValues {
  const {
    name, kind, category, brand, manufacturer, unit, description, images, sku, identifiers, attributes, forSale, sellingPrice, mrp, salesDescription, hsnCode,
    forPurchase, costPrice, purchaseDescription, tracked, valuation, reorderPoint, size,
  } = item;
  const picture = (id: string | null) => (id ? { id } : null);
  return {
    name, kind, category, brand, manufacturer, unit, description, sku, identifiers: { ...identifiers },
    images: { front: picture(images.front), rear: picture(images.rear), others: images.others.map((id) => ({ id })) },
    structure: attributes.length ? 'variants' : 'single', attributes: attributes.length ? attributes : [{ name: '', options: [] }],
    variants: Object.fromEntries(item.variants.map((variant) => [variant.options.join(' / '), { sku: variant.sku, sellingPrice: variant.sellingPrice, costPrice: variant.costPrice }])),
    forSale, sellingPrice, mrp, salesAccount: item.salesAccount || null, salesDescription, taxRateId: item.taxRateId ?? NO_TAX, hsnCode,
    forPurchase, costPrice, purchaseAccount: item.purchaseAccount || null, purchaseDescription, vendor: null,
    tracked, inventoryAccount: item.inventoryAccount || null, valuation, reorderPoint, returnable: item.returnable ? 'yes' : 'no',
    dimensions: { values: [size.length, size.width, size.height], unit: size.unit }, weight: { values: [size.weight], unit: size.weightUnit },
  };
}
