import { generatePath, Link } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { useMoney } from '@/features/onboarding';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { useHeldBills } from '../hooks/useSales';

const MOST = 5;

/** Bills that wait for their customer. Nothing is shown when none waits. */
export function HeldToday({ sessionId }: { sessionId: string }) {
  const { format } = useMoney();
  const held = useHeldBills(sessionId);
  const bills = held.data?.items ?? [];
  if (held.error) return <Alert variant="error" action={<Button variant="outline" size="sm" onClick={() => void held.refetch()}>{uiText.retry}</Button>}>{`Bills on hold: ${getErrorMessage(held.error)}`}</Alert>;
  if (!bills.length) return null;
  return (
    <section aria-labelledby="held">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="held" className="text-lg font-semibold">On hold ({bills.length})</h2>
        <Link to={generatePath(ROUTES.posSession, { sessionId })} className="rounded-md text-sm text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-focus">Take back in billing</Link>
      </div>
      <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface text-sm">
        {bills.slice(0, MOST).map(({ id, name, heldAt, itemsCount, total, cashier }) => (
          <li key={id} className="flex items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0"><p className="font-medium break-words">{name || `Bill of ${formatMoment(heldAt)}`}</p><p className="text-muted">{itemsCount === 1 ? '1 item' : `${itemsCount} items`}, {cashier}</p></div>
            <p className="font-semibold tabular-nums">{format(total)}</p>
          </li>
        ))}
        {bills.length > MOST && <li className="px-4 py-3 text-muted">and {bills.length - MOST} more</li>}
      </ul>
    </section>
  );
}
