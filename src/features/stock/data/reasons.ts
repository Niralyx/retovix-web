import type { AdjustmentReason } from '../services/stock.service';

interface Reason {
  value: AdjustmentReason;
  label: string;
  /** Some reasons can only add or only take out stock. */
  only?: 'in' | 'out';
}

export const REASONS: Reason[] = [
  { value: 'made', label: 'Made in shop', only: 'in' }, { value: 'received', label: 'Received from supplier', only: 'in' },
  { value: 'opening', label: 'Opening stock', only: 'in' }, { value: 'count', label: 'Stock count' }, { value: 'found', label: 'Extra stock found', only: 'in' },
  { value: 'damaged', label: 'Damaged', only: 'out' }, { value: 'expired', label: 'Expired', only: 'out' }, { value: 'lost', label: 'Lost or stolen', only: 'out' },
  { value: 'own_use', label: 'Used in the shop', only: 'out' }, { value: 'other', label: 'Other reason' },
];
export const reasonOf = (value: string | null) => REASONS.find((reason) => reason.value === value);
