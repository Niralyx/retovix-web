import { ROUTES } from '@/config/routes';
import type { ImportConfig, ImportField, ImportModule, ImportRecord } from '@/features/import/types/import.types';
import type { TaxRate } from '@/features/taxes/services/taxes.service';
import { MAX_VARIANTS } from '../utils/variants';
import { IDENTIFIERS, INVENTORY_ACCOUNTS, LENGTH_UNITS, PURCHASE_ACCOUNTS, SALES_ACCOUNTS, UNITS, VALUATIONS, WEIGHT_UNITS } from './options';

export const ITEM_IMPORT: ImportModule = {
  id: 'items', name: 'Items', noun: 'item',
  paths: { list: ROUTES.items, start: ROUTES.importItems, history: ROUTES.itemImportHistory, result: ROUTES.itemImport },
};

const UNIT_WORDS: Record<string, string[]> = { piece: ['pcs', 'pc', 'nos', 'no', 'pieces', 'each'], kg: ['kgs', 'kilogram', 'kilo'], g: ['gm', 'gms', 'gram', 'grams'], pack: ['pkt', 'packet'], box: ['boxes'], l: ['ltr', 'litre', 'liter'], ml: ['millilitre'] };
const price = { type: 'number', min: 0 } as const;

const description = (key: string, label: string): ImportField => ({ key, label, maxLength: 2000 });

const ATTRIBUTES = [1, 2, 3];
/** What each variant has for itself. All other fields belong to the item. */
const OF_VARIANT = new Set(['sku', 'sellingPrice', 'costPrice', ...IDENTIFIERS.map(({ type }) => type), ...ATTRIBUTES.map((n) => `option${n}`)]);

/** Rows with attributes and the same name are the variants of one item. The server checks the same. */
function checkVariants(rows: { row: number; record: ImportRecord }[], labelOf: (key: string) => string): Map<number, string> {
  const problems = new Map<number, string>();
  /** For each item: the first row with a value for each field, and the row of each variant. */
  const items = new Map<string, { filled: Map<string, { row: number; value: string }>; options: Map<string, number> }>();
  const text = (value: unknown) => String(value ?? '').toLowerCase();
  for (const { row, record } of rows) {
    if (!ATTRIBUTES.some((n) => record[`attribute${n}`])) continue;
    const item = items.get(text(record.name)) ?? { filled: new Map<string, { row: number; value: string }>(), options: new Map<string, number>() };
    items.set(text(record.name), item);
    // An empty cell is like the other rows, but every row names all attributes.
    const own = Object.entries({ attribute1: '', attribute2: '', attribute3: '', ...record }).filter(([key]) => !OF_VARIANT.has(key)).map(([key, value]) => ({ key, value: text(value) }));
    const other = own.map(({ key, value }) => ({ key, value, first: item.filled.get(key) })).find(({ value, first }) => first && first.value !== value);
    const options = ATTRIBUTES.map((n) => text(record[`option${n}`])).join(' / ');
    const same = item.options.get(options);
    if (other?.first) problems.set(row, `${labelOf(other.key)} is not the same as in row ${other.first.row}, which is a variant of the same item`);
    else if (same !== undefined) problems.set(row, `The same variant is already in row ${same}`);
    else if (item.options.size >= MAX_VARIANTS) problems.set(row, `An item can have up to ${MAX_VARIANTS} variants`);
    else {
      item.options.set(options, row);
      for (const { key, value } of own) if (!item.filled.has(key)) item.filled.set(key, { row, value });
    }
  }
  return problems;
}

/** The fields of the New Item form. Tax and HSN only for a shop that is registered for GST. */
export const itemImport = (taxRates: TaxRate[] | null): ImportConfig => {
  const config: ImportConfig = {
    module: ITEM_IMPORT, matchKey: 'sku',
    tips: [
      'Give every item its own SKU. It is how an item is found again when you import it a second time.',
      ...(taxRates ? ['Write the tax as in your tax settings, such as "GST 5%", or only its rate, such as 5. Items without a tax get your default tax.'] : []),
      'An item with variants has one row for each size or colour. Repeat its name and details in every row; the last rows of the sample file show it.',
    ],
    sections: [
      {
        title: 'Item Details',
        fields: [
          { key: 'name', label: 'Item Name', required: true, maxLength: 150, aliases: ['Name', 'Product', 'Product Name', 'Item'], sample: 'Basmati Rice 1 kg' },
          { key: 'sku', label: 'SKU', unique: true, maxLength: 60, aliases: ['Item Code', 'Product Code', 'Code'], sample: 'RICE-1KG' },
          { key: 'kind', label: 'Product Type', type: 'choice', choices: [{ value: 'goods', label: 'Goods', aliases: ['good', 'product'] }, { value: 'service', label: 'Service', aliases: ['services'] }], aliases: ['Type'], sample: 'Goods' },
          { key: 'unit', label: 'Unit', type: 'choice', anyChoice: true, maxLength: 20, choices: UNITS.map(({ value, label }) => ({ value, label, aliases: UNIT_WORDS[value] ?? [] })), aliases: ['Usage Unit', 'UOM', 'Unit Name'], sample: 'pack' },
          { key: 'category', label: 'Category', lookup: 'categories', maxLength: 60, aliases: ['Category Name', 'Group'], sample: 'Groceries' },
          { key: 'brand', label: 'Brand', lookup: 'brands', maxLength: 60, sample: 'Good Harvest' },
          { key: 'manufacturer', label: 'Manufacturer', lookup: 'manufacturers', maxLength: 60 },
          { ...description('description', 'Description'), aliases: ['Item Description'] },
          { key: 'returnable', label: 'Is Returnable Item', type: 'boolean', aliases: ['Returnable'], sample: 'Yes' },
          { key: 'active', label: 'Status', type: 'choice', choices: [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }], sample: 'Active' },
        ],
      },
      {
        title: 'Variants',
        fields: ATTRIBUTES.flatMap((n): ImportField[] => [
          { key: `attribute${n}`, label: `Attribute ${n}`, maxLength: 40, aliases: [`Attribute Name ${n}`, `Option${n} Name`] },
          { key: `option${n}`, label: `Option ${n}`, maxLength: 60, aliases: [`Attribute Option ${n}`, `Attribute Value ${n}`, `Option${n} Value`] },
        ]),
      },
      {
        title: 'Sales Information',
        fields: [
          { key: 'forSale', label: 'Sellable', type: 'boolean', sample: 'Yes' },
          { key: 'sellingPrice', label: 'Selling Price', ...price, aliases: ['Rate', 'Price', 'Sales Price', 'Sale Price'], sample: '120' },
          { key: 'mrp', label: 'MRP', ...price, aliases: ['Maximum Retail Price'], sample: '130' },
          { key: 'salesAccount', label: 'Sales Account', type: 'choice', choices: SALES_ACCOUNTS },
          description('salesDescription', 'Sales Description'),
          ...(taxRates ? [
            { key: 'taxRateId', label: 'Tax', type: 'choice', choices: [{ value: 'none', label: 'No tax', aliases: ['0', 'Exempt', 'Nil'] }, ...taxRates.filter((rate) => rate.active).map(({ id, name, ratePercent }) => ({ value: id, label: name, aliases: [String(ratePercent)] }))], aliases: ['Tax Name', 'Tax Rate', 'GST', 'GST Rate'], sample: 'GST 5%' },
            { key: 'hsnCode', label: 'HSN / SAC Code', aliases: ['HSN', 'SAC', 'HSN Code', 'HSN/SAC'], validate: (code) => (/^(\d{4}|\d{6}|\d{8})$/.test(String(code)) ? undefined : 'The HSN / SAC code must have 4, 6 or 8 digits'), sample: '100630' },
          ] satisfies ImportField[] : []),
        ],
      },
      {
        title: 'Purchase Information',
        fields: [
          { key: 'forPurchase', label: 'Purchasable', type: 'boolean', sample: 'Yes' },
          { key: 'costPrice', label: 'Cost Price', ...price, aliases: ['Purchase Price', 'Purchase Rate', 'Cost'], sample: '95' },
          { key: 'purchaseAccount', label: 'Purchase Account', type: 'choice', choices: PURCHASE_ACCOUNTS },
          description('purchaseDescription', 'Purchase Description'),
        ],
      },
      {
        title: 'Inventory Information',
        fields: [
          { key: 'tracked', label: 'Track Inventory', type: 'boolean', aliases: ['Track Stock'], sample: 'Yes' },
          { key: 'inventoryAccount', label: 'Inventory Account', type: 'choice', choices: INVENTORY_ACCOUNTS, sample: 'Inventory Asset' },
          { key: 'valuation', label: 'Inventory Valuation Method', type: 'choice', choices: VALUATIONS.map(({ value, label }) => ({ value, label })), aliases: ['Valuation Method'], sample: 'FIFO' },
          { key: 'reorderPoint', label: 'Reorder Point', type: 'number', min: 0, aliases: ['Reorder Level'], sample: '10' },
        ],
      },
      {
        title: 'Identifiers',
        fields: IDENTIFIERS.map(({ type, label, pattern, problem }) => ({
          key: type, label, unique: type !== 'mpn', maxLength: 70, ...(type === 'ean' && { aliases: ['Barcode', 'EAN Code'] }),
          validate: (code) => (!pattern || pattern.test(String(code)) ? undefined : problem),
        })),
      },
      {
        title: 'Fulfilment Details',
        fields: [
          { key: 'length', label: 'Length', type: 'number', min: 0 }, { key: 'width', label: 'Width', type: 'number', min: 0 }, { key: 'height', label: 'Height', type: 'number', min: 0 },
          { key: 'dimensionUnit', label: 'Dimension Unit', type: 'choice', choices: LENGTH_UNITS },
          { key: 'weight', label: 'Weight', type: 'number', min: 0, sample: '1' },
          { key: 'weightUnit', label: 'Weight Unit', type: 'choice', choices: WEIGHT_UNITS, sample: 'kg' },
        ],
      },
    ],
    samples: [['Red', 'S'], ['Red', 'M']].map(([colour = '', size = '']) => ({
      name: 'Cotton T-Shirt', sku: `TSHIRT-${colour}-${size}`.toUpperCase(), kind: 'Goods', unit: 'pcs', category: 'Clothing', attribute1: 'Colour', option1: colour, attribute2: 'Size', option2: size, sellingPrice: '399', costPrice: '250',
    })),
    checkRow: (record) => {
      for (const n of ATTRIBUTES) {
        if (Boolean(record[`attribute${n}`]) !== Boolean(record[`option${n}`])) return `Attribute ${n} needs both a name, such as Size, and an option, such as Small`;
      }
      return checkPrices(record);
    },
  };
  const labels = new Map(config.sections.flatMap(({ fields }) => fields.map(({ key, label }) => [key, label])));
  return { ...config, checkTogether: (rows) => checkVariants(rows, (key) => labels.get(key) ?? key) };
};

const checkPrices = ({ kind, unit, forSale, sellingPrice, mrp, forPurchase, costPrice }: ImportRecord): string | undefined => {
  if (kind !== 'service' && !unit) return 'Enter the unit of the item';
  if (forSale !== false && sellingPrice === undefined) return 'Enter the selling price of the item';
  if (forSale === false && forPurchase === false) return 'The item must be sellable or purchasable';
  if (forPurchase === true && costPrice === undefined) return 'Enter the cost price of the item';
  if (typeof mrp === 'number' && typeof sellingPrice === 'number' && sellingPrice > mrp) return 'The selling price cannot be higher than the MRP';
  return undefined;
};
