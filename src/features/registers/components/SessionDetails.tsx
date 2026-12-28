import { ArrowDownToLine, ArrowUpFromLine, LockKeyhole, Printer, ScanBarcode } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import { DetailsPane, Facts } from '@/components/layout/split';
import { Printed } from '@/components/shared/receipt';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { METHOD_LABELS } from '@/features/sales/utils/sales-text';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { useSession } from '../hooks/useRegisters';
import type { Session } from '../services/registers.service';
import { CashMoveDialog, CloseRegisterDialog } from './CashDialogs';
import { ClosingPaper } from './ClosingPaper';
import { Difference } from './Difference';

/** One session: cash in and out while it is open, and its result once it is closed. */
export function SessionDetails({ sessionId, onClose }: { sessionId: string; onClose: () => void }) {
  const canUse = usePermission().can('pos.use');
  const navigate = useNavigate();
  const session = useSession(sessionId);
  const [dialog, setDialog] = useState<'in' | 'out' | 'close' | null>(null);
  const close = () => setDialog(null);
  const { data } = session;
  const { format } = useMoney();
  return (
    <DetailsPane
      noun="session" list="Sessions" onClose={onClose} counter
      actions={data && <><h2 className="min-w-0 text-xl font-semibold break-words">{data.register}</h2><Badge {...(data.status === 'open' && { variant: 'success' })}>{data.status === 'open' ? 'Open' : 'Closed'}</Badge></>}
    >
      <title>{`${data?.register ?? 'Session'} · ${appConfig.name}`}</title>
      <AsyncView data={data} isLoading={session.isLoading} error={session.error && getErrorMessage(session.error)} onRetry={() => void session.refetch()}>
        {(ready) => {
          const { branch, status, openedAt, openedBy, closedAt, closedBy, note, salesCount, cancelledCount, returnsCount } = ready;
          const open = status === 'open';
          return (
            <div className="mx-auto flex w-full max-w-md flex-col gap-4 p-4 lg:p-6">
              {canUse && open && (
                <div className="grid grid-cols-2 gap-2">
                  <Button size="lg" leftIcon={ScanBarcode} className="col-span-2" onClick={() => void navigate(generatePath(ROUTES.posSession, { sessionId }))}>Billing</Button>
                  <Button variant="outline" leftIcon={ArrowDownToLine} onClick={() => setDialog('in')}>Cash In</Button>
                  <Button variant="outline" leftIcon={ArrowUpFromLine} onClick={() => setDialog('out')}>Cash Out</Button>
                  <Button variant="outline" leftIcon={LockKeyhole} className="col-span-2" onClick={() => setDialog('close')}>Close Register</Button>
                </div>
              )}
              {!open && <Button variant="outline" leftIcon={Printer} onClick={() => window.print()}>Print Closing</Button>}
              {ready.closing && <PaymentsSlip closing={ready.closing} />}
              <CashSlip session={ready} />
              <div className="rounded-md bg-surface px-4 py-1 [&>dl]:border-0">
                <Facts facts={[['Store', branch], ['Opened', `${formatMoment(openedAt)}, ${openedBy}`], ['Closed', closedAt && `${formatMoment(closedAt)}, ${closedBy}`], ['Bills', salesCount], ['Returns', returnsCount || null], ['Cancelled bills', cancelledCount ? `${cancelledCount}${ready.closing ? ` (${format(ready.closing.cancelled)})` : ''}` : null], ['Discounts given', ready.closing?.discounts ? format(ready.closing.discounts) : null], ['Note', note]]} />
              </div>
              {!open && <Printed><ClosingPaper session={ready} /></Printed>}
              {(dialog === 'in' || dialog === 'out') && <CashMoveDialog sessionId={ready.id} type={dialog} onClose={close} />}
              {dialog === 'close' && <CloseRegisterDialog session={ready} onClose={close} />}
            </div>
          );
        }}
      </AsyncView>
    </DetailsPane>
  );
}

const part = 'mt-3 flex flex-col gap-2 border-t border-dashed border-control-line pt-3';

function Row({ label, hint, strong, children }: { label: ReactNode; hint?: string; strong?: boolean; children: ReactNode }) {
  return (
    <div className={strong ? 'flex justify-between gap-4 text-lg font-semibold' : 'flex justify-between gap-4'}>
      <dt className="min-w-0 break-words">{label}{hint && <span className="block text-xs text-muted">{hint}</span>}</dt>
      <dd className="shrink-0 text-end font-medium">{children}</dd>
    </div>
  );
}

/** All that was paid at this register, whatever the way. */
function PaymentsSlip({ closing: { payments, total } }: { closing: NonNullable<Session['closing']> }) {
  const { format } = useMoney();
  return (
    <section aria-labelledby="paid" className="receipt-edge bg-surface">
      <div className="px-5 pt-4 pb-6 text-sm tabular-nums">
        <h3 id="paid" className="font-semibold">Payments</h3>
        {payments.length > 0 ? (
          <dl className={part}>
            {payments.map(({ method, received, refunded, net }) => (
              <Row key={method} label={METHOD_LABELS[method]} {...(refunded > 0 && { hint: `${format(received)} received, ${format(refunded)} paid back` })}>{format(net)}</Row>
            ))}
          </dl>
        ) : <p className={`${part} text-muted`}>Nothing was billed in this session.</p>}
        {payments.length > 0 && <dl className={part}><Row label="Total" strong>{format(total)}</Row></dl>}
      </div>
    </section>
  );
}

/** The cash of the drawer, as a till slip. */
function CashSlip({ session: { status, openingCash, expectedCash, countedCash, difference, moves, cashSales, cashRefunds } }: { session: Session }) {
  const { format } = useMoney();
  return (
    <section aria-labelledby="cash" className="receipt-edge bg-surface">
      <div className="px-5 pt-4 pb-6 text-sm tabular-nums">
        <h3 id="cash" className="font-semibold">Cash in the drawer</h3>
        <dl className={part}>
          <Row label="Opening cash">{format(openingCash)}</Row>
          {cashSales !== null && <Row label="Cash sales">{format(cashSales)}</Row>}
          {cashRefunds ? <Row label="Cash refunds">-{format(cashRefunds)}</Row> : null}
          {moves.map(({ type, amount, reason, at, by }) => <Row key={`${at}-${reason}`} label={reason} hint={`${type === 'in' ? 'Cash in' : 'Cash out'}, ${formatMoment(at)}, ${by}`}>{type === 'in' ? '+' : '-'}{format(amount)}</Row>)}
        </dl>
        {expectedCash !== null && countedCash !== null && (
          <dl className={part}><Row label="Expected cash">{format(expectedCash)}</Row><Row label="Counted cash">{format(countedCash)}</Row></dl>
        )}
        {difference !== null && <dl className={part}><Row label="Difference" strong><Difference value={difference} /></Row></dl>}
        {status === 'open' && <p className={`${part} text-muted`}>The expected cash is shown after closing, so that the drawer is counted honestly.</p>}
      </div>
    </section>
  );
}
