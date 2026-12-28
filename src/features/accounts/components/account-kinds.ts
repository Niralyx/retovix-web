import { Banknote, CreditCard, Landmark, Smartphone, type LucideIcon } from 'lucide-react';
import type { Account, AccountKind } from '../services/accounts.service';

export const ACCOUNT_KINDS: Record<AccountKind, { label: string; icon: LucideIcon; example: string }> = {
  cash: { label: 'Cash', icon: Banknote, example: 'e.g. Cash at Anna Nagar' },
  bank: { label: 'Bank', icon: Landmark, example: 'e.g. HDFC Bank' },
  upi: { label: 'UPI', icon: Smartphone, example: 'e.g. Paytm' },
  card: { label: 'Card machine', icon: CreditCard, example: 'e.g. Pine Labs' },
};
export const KIND_OPTIONS = (['cash', 'bank', 'upi', 'card'] as const).map((value) => ({ value, label: ACCOUNT_KINDS[value].label }));

/** An overdraft is less than 0. */
export const LOWEST = -1_000_000_000;
export const last4Rule = (value: string) => /^(\d{4})?$/.test(value.trim()) || 'Enter the last 4 digits';
export const nameOf = ({ name, last4 }: Pick<Account, 'name' | 'last4'>) => (last4 ? `${name} ··${last4}` : name);
