import { ChevronDown, Clock } from 'lucide-react';
import { generatePath, Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { rowLink, SplitView } from '@/components/layout/split';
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
import { SessionDetails } from '../components/SessionDetails';
import { useSessions } from '../hooks/useRegisters';

const FILTERS = [{ id: 'all', title: 'All Sessions' }, { id: 'open', title: 'Open Sessions' }, { id: 'closed', title: 'Closed Sessions' }] as const;
const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** Every time a register was open, newest first, and the chosen one beside them. */
export function SessionsPage() {
  const navigate = useNavigate();
  const { sessionId } = useParams();
  const address = useLocation().search;
  const [params, setParams] = useSearchParams();
  const filter = FILTERS.find(({ id }) => id === params.get('show')) ?? FILTERS[0];
  const page = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const sessions = useSessions({ status: filter.id, page });
  const canUse = usePermission().can('pos.use');
  const { format } = useMoney();
  const show = (status: string, next: number) => setParams({ ...(status !== 'all' && { show: status }), ...(next > 1 && { page: String(next) }) }, { replace: true });
  return (
    <SplitView details={sessionId && <SessionDetails key={sessionId} sessionId={sessionId} onClose={() => void navigate({ pathname: ROUTES.sessions, search: address })} />}>
      {!sessionId && <title>{`Sessions · ${appConfig.name}`}</title>}
      <header className="flex items-center border-b border-line px-4 py-3 md:px-6">
        <h1 className="sr-only">{filter.title}</h1>
        <DropdownMenu
          items={FILTERS.map(({ id, title }) => ({ label: title, onSelect: () => show(id, 1) }))}
          trigger={(props) => <button type="button" {...props} aria-label={`Show: ${filter.title}`} className={`flex min-h-10 items-center gap-1.5 text-lg font-semibold ${focus}`}>{filter.title}<ChevronDown aria-hidden className="size-4 text-primary" /></button>}
        />
      </header>
      <AsyncView
        data={sessions.data} isLoading={sessions.isLoading} error={sessions.error && getErrorMessage(sessions.error)} onRetry={() => void sessions.refetch()} isEmpty={({ total }) => total === 0}
        empty={<div className="p-4 md:p-6"><EmptyState icon={Clock} title={filter.id === 'all' ? 'No sessions yet' : `There are no ${filter.title.toLowerCase()}`} description="A session starts when a register is opened, and ends when its cash is counted." {...(canUse && { action: <Button variant="outline" onClick={() => void navigate(ROUTES.registers)}>Go to POS Registers</Button> })} /></div>}
      >
        {({ items, total, pageSize }) => (
          <>
            <table aria-busy={sessions.isPlaceholderData} className={cn('w-full text-sm', sessions.isPlaceholderData && 'opacity-60')}>
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th scope="col" className={`${cell} ps-4 md:ps-6`}>Register</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Opened</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Closed</th>
                  <th scope="col" className={`${amount} hidden @4xl:table-cell`}>Opening cash</th><th scope="col" className={`${amount} hidden @4xl:table-cell`}>Counted cash</th><th scope="col" className={`${amount} pe-4 md:pe-6`}>Difference</th>
                </tr>
              </thead>
              <tbody>
                {items.map(({ id, register, branch, status, openedAt, openedBy, closedAt, closedBy, openingCash, countedCash, difference }) => (
                  <tr key={id} className={cn('relative border-b border-line', id === sessionId ? 'bg-primary-subtle' : 'hover:bg-page')}>
                    <td className={`${cell} ps-4 md:ps-6`}>
                      <Link to={{ pathname: generatePath(ROUTES.session, { sessionId: id }), search: address }} aria-label={`${register}, ${formatMoment(openedAt)}`} aria-current={id === sessionId ? 'true' : undefined} className={`break-words ${rowLink}`}>{register}</Link>
                      <p className="mt-0.5 text-xs text-muted">{branch}</p><p className="mt-0.5 text-xs text-muted @2xl:hidden">{formatMoment(openedAt)}</p>
                    </td>
                    <td className={`${cell} hidden @2xl:table-cell`}>{formatMoment(openedAt)}<p className="text-xs text-muted">{openedBy}</p></td>
                    <td className={`${cell} hidden @2xl:table-cell`}>{closedAt && <>{formatMoment(closedAt)}<p className="text-xs text-muted">{closedBy}</p></>}</td>
                    <td className={`${amount} hidden @4xl:table-cell`}>{format(openingCash)}</td><td className={`${amount} hidden @4xl:table-cell`}>{countedCash !== null && format(countedCash)}</td>
                    <td className={`${amount} pe-4 md:pe-6`}>{status === 'open' ? <Badge variant="success">Open</Badge> : <Difference value={difference} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PageNav page={page} pageSize={pageSize} total={total} count={items.length} onPage={(next) => show(filter.id, next)} />
          </>
        )}
      </AsyncView>
    </SplitView>
  );
}
