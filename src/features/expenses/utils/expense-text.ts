import type { BadgeProps } from '@/components/ui/badge';
import type { Expense, ExpenseStatus } from '../services/expenses.service';

export const STATUSES: Record<ExpenseStatus, { label: string; variant: NonNullable<BadgeProps['variant']> }> = {
  pending: { label: 'Pending', variant: 'warning' },
  approved: { label: 'Approved', variant: 'success' },
  reversed: { label: 'Reversed', variant: 'neutral' },
};
/** "Cash · Counter 1" when the drawer of a register paid it. */
export const paidFrom = ({ account, register }: Pick<Expense, 'account' | 'register'>) => (register ? `${account} · ${register}` : account);
