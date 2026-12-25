import { ArrowDownToLine, ArrowUpFromLine, ChevronLeft, ScanBarcode } from 'lucide-react';
import { useState } from 'react';
import { generatePath, Link, useNavigate, useParams } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { useMoney } from '@/features/onboarding';
import { usePermission } from '@/features/auth';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { CashMoveDialog, CloseRegisterDialog } from '../components/CashDialogs';
import { Difference } from '../components/Difference';
import { useSession } from '../hooks/useRegisters';
import type { Session } from '../services/registers.service';

const cell = 'px-3 py-3 text-start align-top';

/** One session: cash in and out while it is open, and its result once it is closed. */
export function SessionPage() {
  const { sessionId = '' } = useParams();
  const canUse = usePermission().can('pos.use');
  const navigate = useNavigate();
  const session = useSession(sessionId);
  const [dialog, setDialog] = useState<'in' | 'out' | 'close' | null>(null);
  const close = () => setDialog(null);
  const { data } = session;
  const title = data?.register ?? 'Session';
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${title} · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 md:px-6">
        <Link to={ROUTES.sessions} aria-label="Back to sessions" className="-ms-2 grid size-8 place-items-center rounded-md hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus"><ChevronLeft aria-hidden className="size-5" /></Link>
        <h1 className="text-lg font-medium break-words">{title}</h1>
        {data && <Badge {...(data.status === 'open' && { variant: 'success' })}>{data.status === 'open' ? 'Open' : 'Closed'}</Badge>}
        {canUse && data?.status === 'open' && (
          <div className="ms-auto flex flex-wrap gap-2 max-md:w-full">
            <Button variant="outline" leftIcon={ArrowDownToLine} onClick={() => setDialog('in')}>Cash In</Button>
            <Button variant="outline" leftIcon={ArrowUpFromLine} onClick={() => setDialog('out')}>Cash Out</Button>
            <Button variant="outline" onClick={() => setDialog('close')}>Close Register</Button>
            <Button leftIcon={ScanBarcode} onClick={() => void navigate(generatePath(ROUTES.posSession, { sessionId }))}>Billing</Button>
          </div>
        )}
      </header>
      <AsyncView data={data} isLoading={session.isLoading} error={session.error && getErrorMessage(session.error)} onRetry={() => void session.refetch()}>
        {(ready) => (
          <>
            <Details session={ready} />
            {(dialog === 'in' || dialog === 'out') && <CashMoveDialog sessionId={ready.id} type={dialog} onClose={close} />}
            {dialog === 'close' && <CloseRegisterDialog session={ready} onClose={close} />}
          </>
        )}
      </AsyncView>
    </div>
  );
}

function Details({ session: { branch, status, openedAt, openedBy, closedAt, closedBy, openingCash, expectedCash, countedCash, difference, note, moves, salesCount, cancelledCount, cashSales, returnsCount, cashRefunds } }: { session: Session }) {
  const { format } = useMoney();
  const facts = [['Store', branch], ['Opened', `${formatMoment(openedAt)}, ${openedBy}`], ['Closed', closedAt && `${formatMoment(closedAt)}, ${closedBy}`], ['Bills', String(salesCount)], ['Cancelled bills', cancelledCount ? String(cancelledCount) : ''], ['Returns', returnsCount ? String(returnsCount) : ''], ['Note', note]];
  const cash = [['Opening cash', format(openingCash)], ...(cashSales === null ? [] : [['Cash sales', format(cashSales)]]), ...(cashRefunds ? [['Cash refunds', `-${format(cashRefunds)}`]] : []), ...(expectedCash !== null && countedCash !== null ? [['Expected cash', format(expectedCash)], ['Counted cash', format(countedCash)]] : [])];
  return (
    <div className="flex flex-col gap-6 px-4 py-6 text-sm md:px-6">
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {facts.filter(([, text]) => text).map(([label, text]) => <div key={label}><dt className="text-muted">{label}</dt><dd className="mt-0.5 break-words">{text}</dd></div>)}
      </dl>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
        {cash.map(([label, text]) => <div key={label} className="rounded-md border border-line p-4"><dt className="text-muted">{label}</dt><dd className="mt-1 text-lg font-semibold break-words tabular-nums">{text}</dd></div>)}
        {difference !== null && <div className="rounded-md border border-line p-4"><dt className="text-muted">Difference</dt><dd className="mt-1 text-lg font-semibold break-words tabular-nums"><Difference value={difference} /></dd></div>}
      </dl>
      {status === 'open' && <p className="text-muted">The expected cash is shown after closing, so that the drawer is counted honestly.</p>}
      <section className="flex flex-col gap-3">
        <h2 className="text-base font-medium">Cash in and out</h2>
        {moves.length ? (
          <div className="relative scrollbar-slim overflow-x-auto rounded-md border border-line">
            <table className="w-full min-w-md">
              <thead className="bg-page text-xs text-muted uppercase"><tr><th scope="col" className={cell}>Time</th><th scope="col" className={cell}>Reason</th><th scope="col" className={cell}>By</th><th scope="col" className="px-3 py-3 text-end">Amount</th></tr></thead>
              <tbody>
                {moves.map(({ type, amount, reason, at, by }) => (
                  <tr key={`${at}-${reason}`} className="border-t border-line">
                    <td className={cell}>{formatMoment(at)}</td><td className={`${cell} break-words`}>{reason}</td><td className={cell}>{by}</td><td className="px-3 py-3 text-end align-top font-medium tabular-nums">{type === 'in' ? '+' : '-'}{format(amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-muted">No cash was put in or taken out.</p>}
      </section>
    </div>
  );
}
