import type { ReactNode } from 'react';
import { useMoney } from '@/features/onboarding';
import { useReceipt } from '@/features/organization/hooks/useReceipt';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { METHOD_LABELS } from '@/features/sales/utils/sales-text';
import { formatMoment } from '@/utils/date';
import type { Session } from '../services/registers.service';

const row = 'flex justify-between gap-3';
const part = 'border-t border-dashed border-foreground py-2 tabular-nums';
const Row = ({ name, children }: { name: string; children: ReactNode }) => <p className={row}><span className="min-w-0 break-words">{name}</span><span className="min-w-0 text-end break-words">{children}</span></p>;

/** A closed session for the files of the shop, as wide as its paper. */
export function ClosingPaper({ session }: { session: Session }) {
  const { format } = useMoney();
  const shop = useCurrentOrganization()?.name;
  const { width } = useReceipt();
  const { register, branch, openedAt, openedBy, closedAt, closedBy, openingCash, moves, cashSales, cashRefunds, expectedCash, countedCash, difference, salesCount, cancelledCount, returnsCount, closing, note } = session;
  return (
    <article aria-label={`Closing of ${register}`} className={`${width} max-w-full bg-surface text-xs text-foreground`}>
      <header className="pb-2 text-center">
        <p className="text-base font-semibold break-words">{shop}</p>
        <p className="break-words">{branch}</p>
        <p className="mt-2 border-y border-dashed border-foreground py-1 font-semibold uppercase">Register closing</p>
      </header>
      <div className="pb-2">
        <Row name="Register">{register}</Row>
        <Row name="Opened">{formatMoment(openedAt)}, {openedBy}</Row>
        {closedAt && <Row name="Closed">{formatMoment(closedAt)}, {closedBy}</Row>}
      </div>
      {closing && (
        <div className={part}>
          {closing.payments.map(({ method, net }) => <Row key={method} name={METHOD_LABELS[method]}>{format(net)}</Row>)}
          <p className={`${row} text-base font-semibold`}><span>Total</span><span>{format(closing.total)}</span></p>
        </div>
      )}
      <div className={part}>
        <Row name="Bills">{salesCount}</Row>
        <Row name="Returns">{returnsCount}</Row>
        <Row name="Cancelled bills">{cancelledCount}{closing && cancelledCount > 0 && ` (${format(closing.cancelled)})`}</Row>
        {closing && <Row name="Discounts given">{format(closing.discounts)}</Row>}
      </div>
      <div className={part}>
        <Row name="Opening cash">{format(openingCash)}</Row>
        {cashSales !== null && <Row name="Cash sales">{format(cashSales)}</Row>}
        {cashRefunds ? <Row name="Cash refunds">-{format(cashRefunds)}</Row> : null}
        {moves.map(({ type, amount, reason, at }) => <Row key={`${at}-${reason}`} name={`${type === 'in' ? 'Cash in' : 'Cash out'}: ${reason}`}>{type === 'in' ? '+' : '-'}{format(amount)}</Row>)}
        {expectedCash !== null && <Row name="Expected cash">{format(expectedCash)}</Row>}
        {countedCash !== null && <Row name="Counted cash">{format(countedCash)}</Row>}
        {difference !== null && <p className={`${row} text-base font-semibold`}><span>Difference</span><span>{difference > 0 && '+'}{format(difference)}</span></p>}
      </div>
      {note && <p className={`${part} break-words`}>Note: {note}</p>}
    </article>
  );
}
