import type { LabelSize } from '../data/label-sizes';
import type { LabelItem } from '../services/labels.service';
import { barsOf } from './barcode';

/** Left and right of the bars, besides the white space that belongs to them. */
const EDGE = 1;

export interface LabelCode {
  text: string;
  modules: string;
  /** Of all bars together, in millimetres. */
  width: number;
}

/** The barcode of the item, else its SKU. Null: there is none that a scanner can read on this label. */
export function codeOf({ barcode, sku }: Pick<LabelItem, 'barcode' | 'sku'>, { width, bar }: LabelSize): LabelCode | null {
  const text = barcode || sku;
  const bars = text ? barsOf(text) : null;
  if (!bars) return null;
  const room = (width - 2 * EDGE) / (bars.modules.length + bars.quiet);
  // 0.3 / 0.1 is a bit less than 3.
  const thick = Math.min(bar.most, Math.floor(room / bar.step + 1e-6) * bar.step);
  return thick < bar.least - 1e-6 ? null : { text, modules: bars.modules, width: thick * bars.modules.length };
}

/** Fills the free places of the first sheet, then whole ones. Null is a place that stays empty. */
export function pagesOf<T>(labels: T[], perPage: number, first: number) {
  const places: (T | null)[] = [...Array.from({ length: first - 1 }, () => null), ...labels];
  return Array.from({ length: Math.ceil(places.length / perPage) }, (_, page) => places.slice(page * perPage, (page + 1) * perPage));
}
