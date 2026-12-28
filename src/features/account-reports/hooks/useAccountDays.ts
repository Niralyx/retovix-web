import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useListAddress } from '@/hooks/useListAddress';
import { startOfMonth } from '@/utils/date';

/** The accounts, and the days in the address. Starts with this month. `days` is null until the accounts are there and set up. */
export function useAccountDays() {
  const accounts = useAccounts();
  const { days, page, valueOf, change } = useListAddress(['account']);
  const { today = '', startDate = null, accounts: all = [] } = accounts.data ?? {};
  return { accounts, all, today, startDate, days: startDate ? days ?? { from: startOfMonth(today), to: today } : null, page, accountId: valueOf('account'), change };
}
export type AccountDays = ReturnType<typeof useAccountDays>;
