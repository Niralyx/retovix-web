import type { Option } from '@/components/ui/fields';
import type { IdentifierType, ItemFormValues } from '../types/item.types';

/** The units every shop starts with. */
export const UNITS: Option[] = [
  { value: 'piece', label: 'Piece (pcs)' }, { value: 'kg', label: 'Kilogram (kg)' }, { value: 'g', label: 'Gram (g)' }, { value: 'pack', label: 'Pack' },
  { value: 'box', label: 'Box' }, { value: 'l', label: 'Litre (L)' }, { value: 'ml', label: 'Millilitre (ml)' },
];

const list = (...names: string[]): Option[] => names.map((name) => ({ value: name, label: name }));
export const SALES_ACCOUNTS = list('Sales', 'General Income', 'Other Charges');
export const PURCHASE_ACCOUNTS = list('Cost of Goods Sold', 'Materials', 'Packing', 'Other Expenses');
export const INVENTORY_ACCOUNTS = list('Inventory Asset', 'Finished Goods', 'Raw Materials');
export const VALUATIONS: Option[] = [
  { value: 'fifo', label: 'FIFO (First In, First Out)', description: 'The oldest stock is sold first.' },
  { value: 'average', label: 'Weighted Average', description: 'Every piece costs the average of all purchases.' },
];
export const LENGTH_UNITS: Option[] = [{ value: 'cm', label: 'Centimetre (cm)' }, { value: 'mm', label: 'Millimetre (mm)' }, { value: 'in', label: 'Inch (in)' }];
export const WEIGHT_UNITS: Option[] = [{ value: 'kg', label: 'Kilogram (kg)' }, { value: 'g', label: 'Gram (g)' }, { value: 'lb', label: 'Pound (lb)' }, { value: 'oz', label: 'Ounce (oz)' }];

export const IDENTIFIERS: { type: IdentifierType; label: string; info: string; pattern?: RegExp; problem?: string }[] = [
  { type: 'ean', label: 'EAN', info: 'The number below the barcode on most products.', pattern: /^(\d{8}|\d{13})$/, problem: 'An EAN has 8 or 13 digits' },
  { type: 'upc', label: 'UPC', info: 'The barcode number used in the USA and Canada.', pattern: /^\d{12}$/, problem: 'A UPC has 12 digits' },
  { type: 'isbn', label: 'ISBN', info: 'The number of a book.', pattern: /^(\d{9}[\dXx]|\d{13})$/, problem: 'An ISBN has 10 or 13 digits' },
  { type: 'mpn', label: 'MPN', info: 'The part number of the manufacturer.' },
];

export const NO_TAX = 'none';
export const MAX_IMAGES = 15;
export const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export const newItem = (taxRateId: string | null): ItemFormValues => ({
  name: '', kind: 'goods', category: null, brand: null, manufacturer: null, images: { front: null, rear: null, others: [] },
  structure: 'single', unit: null, sku: '', identifiers: { ean: '', upc: '', isbn: '', mpn: '' }, attributes: [{ name: '', options: [] }], variants: {},
  description: '',
  forSale: true, sellingPrice: null, mrp: null, salesAccount: 'Sales', salesDescription: '', taxRateId: taxRateId ?? NO_TAX, hsnCode: '',
  forPurchase: true, costPrice: null, purchaseAccount: 'Cost of Goods Sold', purchaseDescription: '', vendor: null,
  tracked: true, inventoryAccount: null, valuation: 'fifo', reorderPoint: null,
  returnable: 'yes', dimensions: { values: [null, null, null], unit: 'cm' }, weight: { values: [null], unit: 'kg' },
});
