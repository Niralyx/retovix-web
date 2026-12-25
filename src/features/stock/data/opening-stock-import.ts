import { ROUTES } from '@/config/routes';
import type { ImportConfig, ImportModule } from '@/features/import';
import type { StockOptions } from '../services/stock.service';

export const OPENING_STOCK_IMPORT: ImportModule = {
  id: 'opening_stock', name: 'Opening Stock', noun: 'stock entry', plural: 'stock entries', refresh: ['stock', 'items'],
  paths: { list: ROUTES.items, start: ROUTES.importOpeningStock, history: ROUTES.openingStockImportHistory, result: ROUTES.openingStockImport },
};

/** A store is only asked for when there are more. */
export const openingStockImport = (branches: StockOptions['branches']): ImportConfig => {
  const several = branches.length > 1;
  const [first] = branches;
  const keyOf = ({ sku = '', branch }: { sku?: unknown; branch?: unknown }) => `${typeof branch === 'string' ? `${branch}/` : ''}${String(sku)}`;
  return {
    module: OPENING_STOCK_IMPORT, matchKey: 'sku', ...(several && { keyOf }),
    tips: [
      'Add your items first. Each row is matched to an item by its SKU; an item without one can be stocked under New Adjustment.',
      'Without a cost price, the cost price of the item is used.',
      ...(several ? [`Rows without a store go to ${first?.name ?? 'the first store'}.`] : []),
      'For an item with variants, use one row for the SKU of each variant.',
    ],
    sections: [{
      title: 'Stock Details',
      fields: [
        { key: 'sku', label: 'SKU', required: true, unique: !several, maxLength: 60, aliases: ['Item Code', 'Product Code', 'Code'], sample: 'RICE-1KG' },
        { key: 'quantity', label: 'Quantity', required: true, type: 'number', min: 0, max: 10_000_000, aliases: ['Opening Stock', 'Stock', 'Qty', 'Stock On Hand', 'Quantity On Hand'], sample: '40' },
        { key: 'unitCost', label: 'Cost Price', type: 'number', min: 0, aliases: ['Opening Stock Rate', 'Unit Cost', 'Cost', 'Rate', 'Purchase Price', 'Purchase Rate'], sample: '95' },
        ...(several ? [{ key: 'branch', label: 'Store', type: 'choice' as const, choices: branches.map(({ id, name }) => ({ value: id, label: name })), aliases: ['Branch', 'Location', 'Warehouse'], sample: first?.name ?? '' }] : []),
      ],
    }],
    ...(several && {
      checkTogether: (rows) => {
        const seen = new Map<string, number>();
        const problems = new Map<number, string>();
        for (const { row, record } of rows) {
          const key = keyOf({ sku: record.sku, branch: record.branch ?? first?.id }).toLowerCase();
          const before = seen.get(key);
          if (before === undefined) seen.set(key, row);
          else problems.set(row, `SKU ${String(record.sku)} is already in row ${before} for this store`);
        }
        return problems;
      },
    }),
  };
};
