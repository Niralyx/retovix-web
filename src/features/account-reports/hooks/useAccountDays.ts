import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useListAddress } from '@/hooks/useListAddress';
import { isValidIso, startOfMonth } from '@/utils/date';

/** The accounts, and the days in the address. Starts with this month. `days`, and `day` for reports of one day, are null until the accounts are there and set up. */
export function useAccountDays() {
  const accounts = useAccounts();
  const { days, page, valueOf, change } = useListAddress(['account', 'date']);
  const { today = '', startDate = null, accounts: all = [] } = accounts.data ?? {};
  const date = valueOf('date');
  return { accounts, all, today, startDate, days: startDate ? days ?? { from: startOfMonth(today), to: today } : null, page, day: startDate ? (isValidIso(date) ? date : today) : null, accountId: valueOf('account'), change };
}
export type AccountDays = ReturnType<typeof useAccountDays>;
