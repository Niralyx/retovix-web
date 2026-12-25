import { formatDay, formatMinor } from '@/features/organization/utils/format';
import type { StorePrice } from '../services/stores.service';

export const priceText = (minor: number, { currency, billing }: StorePrice) => (minor ? `${formatMinor(minor, currency)} + tax per ${billing === 'yearly' ? 'year' : 'month'}` : 'Free');

/** What changes with one store more. Null on a free plan: nothing does. */
export function oneMoreText(price: StorePrice) {
  const { nowMinor, oneMoreMinor, status, trialEndsAt } = price;
  if (oneMoreMinor === nowMinor) return null;
  const trial = status === 'trialing' && trialEndsAt ? ` Your trial stays free until ${formatDay(trialEndsAt)}.` : '';
  return `Your ${price.planName} plan is priced per store. It will be ${priceText(oneMoreMinor, price)}, now it is ${priceText(nowMinor, price)}.${trial}`;
}
