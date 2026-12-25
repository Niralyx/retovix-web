import { MonitorSmartphone, MoreVertical, Pencil, Plus, ScanBarcode, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { generatePath, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { DropdownMenu, type MenuItem } from '@/components/ui/dropdown-menu';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { usePermission } from '@/features/auth';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { OpenRegisterDialog } from '../components/CashDialogs';
import { RegisterDialog } from '../components/RegisterDialog';
import { useChangeRegisters, useRegisters } from '../hooks/useRegisters';
import { registersService, type Register, type Registers } from '../services/registers.service';

const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const linkButton = `inline-flex h-control items-center gap-2 px-4 text-sm font-medium ${focus}`;

/** The billing counters. `?new=1` starts with the form, for the setup checklist. */
export function RegistersPage() {
  const registers = useRegisters();
  const canManage = usePermission().can('register.manage');
  const [params, setParams] = useSearchParams();
  const [editing, setEditing] = useState<Register | null>(null);
  const [opening, setOpening] = useState<Register | null>(null);
  const setNew = (open: boolean) => setParams(open ? { new: '1' } : {}, { replace: true });
  const add = <Button leftIcon={Plus} onClick={() => setNew(true)}>New Register</Button>;
  return (
    <div className="flex min-h-full flex-col">
      <title>{`POS Registers · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3 md:px-6">
        <h1 className="text-lg font-semibold">POS Registers</h1>
        {canManage && add}
      </header>
      <AsyncView data={registers.data} isLoading={registers.isLoading} error={registers.error && getErrorMessage(registers.error)} onRetry={() => void registers.refetch()}>
        {(data) => (
          <>
            {data.registers.length ? <RegisterCards data={data} onEdit={setEditing} onOpen={setOpening} />
              : <div className="p-4 md:p-6"><EmptyState icon={MonitorSmartphone} title="No registers yet" description="Add a register for each billing counter of your store. Every cashier then opens and closes with their own cash." {...(canManage && { action: add })} /></div>}
            {canManage && (params.has('new') || editing) && (
              <RegisterDialog
                key={editing?.id} register={editing} data={data}
                onClose={() => {
                  setEditing(null);
                  setNew(false);
                }}
              />
            )}
            {opening && <OpenRegisterDialog register={opening} onClose={() => setOpening(null)} />}
          </>
        )}
      </AsyncView>
    </div>
  );
}

function RegisterCards({ data: { registers, branches }, onEdit, onOpen }: { data: Registers; onEdit: (register: Register) => void; onOpen: (register: Register) => void }) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const change = useChangeRegisters<Registers>();
  const { can } = usePermission();
  const canManage = can('register.manage');
  const actions = (register: Register): MenuItem[] => [
    { label: 'Edit', icon: Pencil, onSelect: () => onEdit(register) },
    ...(register.used ? [] : [{
      label: 'Delete', icon: Trash2, danger: true,
      onSelect: () => void confirm({
        title: `Delete ${register.name}?`, message: 'It was never opened, so nothing else is lost.', confirmLabel: 'Delete', variant: 'danger',
        onConfirm: async () => {
          try {
            await change.mutateAsync(() => registersService.remove(register.id));
          } catch (error) {
            throw new Error(getErrorMessage(error), { cause: error });
          }
        },
      }),
    }]),
  ];
  const firstOpen = registers.find(({ session }) => session);
  return (
    <ul className="grid gap-4 p-4 sm:grid-cols-2 md:p-6 xl:grid-cols-3">
      {registers.map((register) => {
        const { id, name, code, branch, storeClosed, session } = register;
        const active = register.active && !storeClosed;
        const more = [...(canManage ? actions(register) : []), ...(can('sale.view') ? [{ label: 'All sessions', onSelect: () => void navigate(ROUTES.sessions) }] : [])];
        const cash = session && generatePath(ROUTES.session, { sessionId: session.id });
        return (
          <li key={id} className="flex flex-col rounded-md border border-line bg-surface p-4">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-semibold break-words">{name}</h2>
                <p className="text-sm break-words text-muted">{[`Code ${code}`, (branches.length > 1 || storeClosed) && branch].filter(Boolean).join(' · ')}</p>
              </div>
              {more.length > 0 && <DropdownMenu
                placement="bottom-end" items={more}
                trigger={(props) => <button type="button" {...props} aria-label={uiText.actionsFor(name)} className={`-me-2 -mt-1 grid size-control place-items-center hover:bg-subtle ${focus}`}><MoreVertical aria-hidden className="size-4" /></button>}
              />}
            </div>
            <div className="mt-4 mb-5 flex gap-3 border-t border-dashed border-line pt-4 text-sm">
              <span aria-hidden className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', session ? 'bg-success' : 'border border-control-line')} />
              <div>
                <p className="font-medium">{session ? 'Open' : active ? 'Closed' : storeClosed ? 'Store closed' : 'Inactive'}</p>
                <p className="text-muted">{session ? `Since ${formatMoment(session.openedAt)}, ${session.openedBy}` : active ? 'Open it to start billing.' : storeClosed ? 'Open its store again first.' : 'It cannot be opened.'}</p>
              </div>
            </div>
            <div className="mt-auto flex flex-wrap items-center gap-2">
              {session && <Link to={generatePath(ROUTES.posSession, { sessionId: session.id })} aria-label={`Billing on ${name}`} className={cn(linkButton, register === firstOpen ? 'bg-primary text-on-primary hover:bg-primary-hover' : 'border border-control-line hover:bg-subtle')}><ScanBarcode aria-hidden className="size-4" />Billing</Link>}
              {cash && can('sale.view') && <Link to={cash} aria-label={`Cash and closing of ${name}`} className={cn(linkButton, 'border border-control-line hover:bg-subtle')}>Cash and Closing</Link>}
              {!session && active && <Button variant={firstOpen ? 'outline' : 'primary'} aria-label={`Open ${name}`} onClick={() => onOpen(register)}>Open Register</Button>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
