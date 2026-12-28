import type { UseQueryResult } from '@tanstack/react-query';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { AsyncView } from '@/components/shared/states';
import { appConfig } from '@/config/app.config';
import { AccountsFirst } from '@/features/accounts/components/AccountsFirst';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import type { AccountDays } from '../hooks/useAccountDays';

interface AccountReportFrameProps<T> {
  title: string;
  icon: LucideIcon;
  /** What works after the accounts were set up. */
  then: string;
  state: AccountDays;
  report: UseQueryResult<T>;
  /** The day or days, and what else can be chosen. */
  filters: ReactNode;
  download: ReactNode;
  children: (data: T) => ReactNode;
}

/** What the reports of the accounts share: filters, download, and their states. */
export function AccountReportFrame<T>({ title, icon, then, state: { accounts, startDate }, report, filters, download, children }: AccountReportFrameProps<T>) {
  const failed = accounts.isError ? accounts : report;
  const { data, isPlaceholderData: stale } = report;
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${title} · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="me-auto text-lg font-semibold">{title}</h1>
        {startDate && (
          <>
            <div className="flex flex-wrap gap-3 max-lg:order-last max-lg:w-full">
              {filters}
            </div>
            {download}
          </>
        )}
      </header>
      {accounts.data && !startDate ? <div className="p-4 md:p-6"><AccountsFirst icon={icon} then={then} /></div> : (
        <AsyncView data={data} isLoading={accounts.isLoading || report.isLoading} error={failed.error && getErrorMessage(failed.error)} onRetry={() => void failed.refetch()}>
          {(ready) => <div aria-busy={stale} className={cn('flex flex-col gap-8 pt-6 pb-32', stale && 'opacity-60')}>{children(ready)}</div>}
        </AsyncView>
      )}
    </div>
  );
}
