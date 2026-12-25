import { ChevronDown, Clock } from 'lucide-react';
import { generatePath, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PageNav } from '@/components/shared/pagination';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { useMoney } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import { usePermission } from '@/features/auth';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { Difference } from '../components/Difference';
import { useSessions } from '../hooks/useRegisters';

const FILTERS = [{ id: 'all', title: 'All Sessions' }, { id: 'open', title: 'Open Sessions' }, { id: 'closed', title: 'Closed Sessions' }] as const;
const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** Every time a register was open, newest first. */
export function SessionsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filter = FILTERS.find(({ id }) => id === params.get('show')) ?? FILTERS[0];
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const sessions = useSessions({ status: filter.id, page });
  const canUse = usePermission().can('pos.use');
  const { format } = useMoney();
  const show = (status: string, next: number) => setParams({ ...(status !== 'all' && { show: status }), ...(next > 1 && { page: String(next) }) }, { replace: true });
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Sessions · ${appConfig.name}`}</title>
      <header className="flex items-center border-b border-line px-4 py-3 md:px-6">
        <h1 className="sr-only">{filter.title}</h1>
        <DropdownMenu
          items={FILTERS.map(({ id, title }) => ({ label: title, onSelect: () => show(id, 1) }))}
          trigger={(props) => <button type="button" {...props} aria-label={`Show: ${filter.title}`} className={`flex min-h-10 items-center gap-1.5 text-lg font-medium ${focus}`}>{filter.title}<ChevronDown aria-hidden className="size-4 text-primary" /></button>}
        />
      </header>
      <AsyncView
        data={sessions.data} isLoading={sessions.isLoading} error={sessions.error && getErrorMessage(sessions.error)} onRetry={() => void sessions.refetch()} isEmpty={({ total }) => total === 0}
        empty={<div className="p-4 md:p-6"><EmptyState icon={Clock} title={filter.id === 'all' ? 'No sessions yet' : `There are no ${filter.title.toLowerCase()}`} description="A session starts when a register is opened, and ends when its cash is counted." {...(canUse && { action: <Button variant="outline" onClick={() => void navigate(ROUTES.registers)}>Go to POS Registers</Button> })} /></div>}
      >
        {({ items, total, pageSize }) => (
          <>
            <table aria-busy={sessions.isPlaceholderData} className={cn('w-full text-sm', sessions.isPlaceholderData && 'opacity-60')}>
              <thead className="border-b border-line bg-page text-xs text-muted uppercase">
                <tr>
                  <th scope="col" className={`${cell} md:ps-6`}>Register</th><th scope="col" className={`${cell} hidden md:table-cell`}>Opened</th><th scope="col" className={`${cell} hidden md:table-cell`}>Closed</th>
                  <th scope="col" className={`${amount} hidden lg:table-cell`}>Opening cash</th><th scope="col" className={`${amount} hidden lg:table-cell`}>Counted cash</th><th scope="col" className={`${amount} md:pe-6`}>Difference</th>
                </tr>
              </thead>
              <tbody>
                {items.map(({ id, register, branch, status, openedAt, openedBy, closedAt, closedBy, openingCash, countedCash, difference }) => (
                  <tr key={id} className="border-b border-line hover:bg-page">
                    <td className={`${cell} md:ps-6`}>
                      <Link to={generatePath(ROUTES.session, { sessionId: id })} aria-label={`${register}, ${formatMoment(openedAt)}`} className={`font-medium break-words text-primary hover:underline ${focus}`}>{register}</Link>
                      <p className="mt-0.5 text-xs text-muted">{branch}</p><p className="mt-0.5 text-xs text-muted md:hidden">{formatMoment(openedAt)}</p>
                    </td>
                    <td className={`${cell} hidden md:table-cell`}>{formatMoment(openedAt)}<p className="text-xs text-muted">{openedBy}</p></td>
                    <td className={`${cell} hidden md:table-cell`}>{closedAt && <>{formatMoment(closedAt)}<p className="text-xs text-muted">{closedBy}</p></>}</td>
                    <td className={`${amount} hidden lg:table-cell`}>{format(openingCash)}</td><td className={`${amount} hidden lg:table-cell`}>{countedCash !== null && format(countedCash)}</td>
                    <td className={`${amount} md:pe-6`}>{status === 'open' ? <Badge variant="success">Open</Badge> : <Difference value={difference} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PageNav page={page} pageSize={pageSize} total={total} count={items.length} onPage={(next) => show(filter.id, next)} />
          </>
        )}
      </AsyncView>
    </div>
  );
}
