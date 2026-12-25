import { ScanBarcode } from 'lucide-react';
import { useState } from 'react';
import { generatePath, Link, useNavigate } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { useRegisters } from '../hooks/useRegisters';
import { isUsable, type Register } from '../services/registers.service';
import { OpenRegisterDialog } from './CashDialogs';

/** The counters: bill on the open ones, open the others. `startWith` shows the cash window of one at once. */
export function RegistersToday({ startWith = null }: { startWith?: Register | null | undefined }) {
  const navigate = useNavigate();
  const registers = useRegisters();
  const canManage = usePermission().can('register.manage');
  const [opening, setOpening] = useState<Register | null>(startWith);
  return (
    <section aria-labelledby="registers">
      <h2 id="registers" className="text-lg font-semibold">Registers</h2>
      <AsyncView data={registers.data} isLoading={registers.isLoading} error={registers.error && getErrorMessage(registers.error)} onRetry={() => void registers.refetch()}>
        {(data) => {
          const usable = data.registers.filter(isUsable);
          if (!usable.length) return (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface p-4 text-sm">
              <p className="text-muted">You need a register before the first bill. It is the counter where you take the money.</p>
              {canManage && <Button onClick={() => void navigate(`${ROUTES.registers}?new=1`)}>Add Register</Button>}
            </div>
          );
          const firstOpen = usable.find(({ session }) => session);
          return (
            <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
              {usable.map((register) => {
                const { id, name, branch, session } = register;
                return (
                  <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                    <span aria-hidden className={cn('size-2.5 shrink-0 rounded-full', session ? 'bg-success' : 'border border-control-line')} />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium break-words">{name}<span className="font-normal text-muted"> · {branch}</span></p>
                      <p className="text-sm text-muted">{session ? `Open since ${formatMoment(session.openedAt)}, ${session.openedBy}` : 'Closed'}</p>
                    </div>
                    <div className="flex items-center gap-4 max-sm:w-full max-sm:flex-row-reverse max-sm:justify-between">
                      {session ? (
                        <>
                          <Link to={generatePath(ROUTES.session, { sessionId: session.id })} className="rounded-md text-sm text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-focus">Cash and closing</Link>
                          <Button variant={register === firstOpen ? 'primary' : 'outline'} leftIcon={ScanBarcode} aria-label={`Bill on ${name}`} onClick={() => void navigate(generatePath(ROUTES.posSession, { sessionId: session.id }))}>Bill</Button>
                        </>
                      ) : <Button variant={firstOpen ? 'outline' : 'primary'} aria-label={`Open ${name}`} onClick={() => setOpening(register)}>Open Register</Button>}
                    </div>
                  </li>
                );
              })}
            </ul>
          );
        }}
      </AsyncView>
      {opening && <OpenRegisterDialog register={opening} onClose={() => setOpening(null)} />}
    </section>
  );
}
