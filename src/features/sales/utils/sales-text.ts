import { appConfig } from '@/config/app.config';
import type { PaymentMethod } from '../services/sales.service';

export const METHOD_LABELS: Record<PaymentMethod, string> = { cash: 'Cash', card: 'Card', upi: 'UPI' };

const quantity = new Intl.NumberFormat(appConfig.locale, { maximumFractionDigits: 3 });
export const formatQuantity = (value: number) => quantity.format(value);

/** With its plus or minus. */
export const signed = (amount: number, format: (amount: number) => string) => `${amount < 0 ? '-' : '+'}${format(Math.abs(amount))}`;

/** What customers usually hand over for a total: the next full 10, 50, 100, 500 and 2,000. */
export function cashSuggestions(total: number) {
  return [...new Set([10, 50, 100, 500, 2000].map((note) => Math.ceil(total / note) * note))].filter((amount) => amount > total).slice(0, 4);
}
