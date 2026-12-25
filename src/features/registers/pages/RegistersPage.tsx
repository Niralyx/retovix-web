import { MonitorSmartphone, MoreVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { generatePath, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, type MenuItem } from '@/components/ui/dropdown-menu';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { usePermission } from '@/features/auth';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { OpenRegisterDialog } from '../components/CashDialogs';
import { RegisterDialog } from '../components/RegisterDialog';
import { useChangeRegisters, useRegisters } from '../hooks/useRegisters';
import { registersService, type Register, type Registers } from '../services/registers.service';

const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const cell = 'px-3 py-3 text-start align-middle';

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
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`POS Registers · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="text-lg font-medium">POS Registers</h1>
        {canManage && add}
      </header>
      <AsyncView data={registers.data} isLoading={registers.isLoading} error={registers.error && getErrorMessage(registers.error)} onRetry={() => void registers.refetch()}>
        {(data) => (
          <>
            {data.registers.length ? <RegisterTable data={data} onEdit={setEditing} onOpen={setOpening} />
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

function RegisterTable({ data: { registers, branches }, onEdit, onOpen }: { data: Registers; onEdit: (register: Register) => void; onOpen: (register: Register) => void }) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const change = useChangeRegisters<Registers>();
  const canManage = usePermission().can('register.manage');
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
  return (
    <table className="w-full text-sm">
      <thead className="border-b border-line bg-page text-xs text-muted uppercase">
        <tr>
          <th scope="col" className={`${cell} md:ps-6`}>Register</th><th scope="col" className={`${cell} hidden md:table-cell`}>Code</th>{branches.length > 1 && <th scope="col" className={`${cell} hidden lg:table-cell`}>Store</th>}
          <th scope="col" className={cell}>Status</th><th scope="col" className="w-40"><span className="sr-only">Open or view</span></th><th scope="col" className="w-14"><span className="sr-only">{uiText.actions}</span></th>
        </tr>
      </thead>
      <tbody>
        {registers.map((register) => {
          const { id, name, code, branch, active, session } = register;
          return (
            <tr key={id} className="border-b border-line hover:bg-page">
              <td className={`${cell} font-medium break-words md:ps-6`}>{name}<span className="block text-xs font-normal text-muted md:hidden">{code}</span></td>
              <td className={`${cell} hidden md:table-cell`}>{code}</td>{branches.length > 1 && <td className={`${cell} hidden lg:table-cell`}>{branch}</td>}
              <td className={cell}>
                {session ? <Badge variant="success">Open</Badge> : active ? <Badge>Closed</Badge> : <Badge>Inactive</Badge>}
                {session && <p className="mt-1 text-xs text-muted">Since {formatMoment(session.openedAt)}, {session.openedBy}</p>}
              </td>
              <td className="py-2 text-end">
                {session ? <Link to={generatePath(ROUTES.posSession, { sessionId: session.id })} aria-label={`Billing on ${name}`} className={`inline-flex min-h-8 items-center px-2 text-primary hover:underline ${focus}`}>Billing</Link>
                  : active && <Button variant="outline" size="sm" aria-label={`Open ${name}`} onClick={() => onOpen(register)}>Open</Button>}
              </td>
              <td className="py-2">
                <DropdownMenu
                  placement="bottom-end" items={[...(canManage ? actions(register) : []), ...(session ? [{ label: 'Cash and closing', onSelect: () => void navigate(generatePath(ROUTES.session, { sessionId: session.id })) }] : []), { label: 'All sessions', onSelect: () => void navigate(ROUTES.sessions) }]}
                  trigger={(props) => <button type="button" {...props} aria-label={uiText.actionsFor(name)} className={`grid size-control place-items-center hover:bg-subtle ${focus}`}><MoreVertical aria-hidden className="size-4" /></button>}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
