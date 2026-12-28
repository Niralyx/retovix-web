import type { BadgeProps } from '@/components/ui/badge';
import type { MoneyRecord, RecordStatus } from '../services/money-records.service';

export const STATUSES: Record<RecordStatus, { label: string; variant: NonNullable<BadgeProps['variant']> }> = {
  pending: { label: 'Pending', variant: 'warning' },
  approved: { label: 'Approved', variant: 'success' },
  reversed: { label: 'Reversed', variant: 'neutral' },
};
/** "Cash · Counter 1" for the drawer of a register. */
export const accountOf = ({ account, register }: Pick<MoneyRecord, 'account' | 'register'>) => (register ? `${account} · ${register}` : account);
