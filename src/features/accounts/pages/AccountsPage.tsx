import { CalendarDays, CircleCheck, CircleOff, MoreVertical, Pencil, Plus, ScrollText, Trash2, Waypoints } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageBar } from '@/components/layout/page';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { DropdownMenu, type MenuItem } from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { useMoney } from '@/features/onboarding';
import { formatDay } from '@/features/organization/utils/format';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { ACCOUNT_KINDS } from '../components/account-kinds';
import { AccountDialog } from '../components/AccountDialog';
import { SalesDialog, StartDateDialog } from '../components/SettingsDialogs';
import { StartAccounts } from '../components/StartAccounts';
import { useAccounts, useChangeAccounts } from '../hooks/useAccounts';
import { accountsService, type Account, type Accounts } from '../services/accounts.service';

const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** Where the money of the business is. The first visit asks for the start balances. */
export function AccountsPage() {
  const accounts = useAccounts();
  const [open, setOpen] = useState<'new' | 'sales' | 'start' | Account | null>(null);
  const { today = '', startDate = null, sales = null, accounts: all = [] } = accounts.data ?? {};
  const close = () => setOpen(null);
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Accounts · ${appConfig.name}`}</title>
      <PageBar title={accounts.data && !startDate ? 'Set Up Accounts' : 'Accounts'}>
        {startDate && (
          <>
            <Button leftIcon={Plus} onClick={() => setOpen('new')}>New Account</Button>
            <DropdownMenu
              placement="bottom-end" items={[{ label: 'Where Sales Go', icon: Waypoints, onSelect: () => setOpen('sales') }, { label: 'Start Date', icon: CalendarDays, onSelect: () => setOpen('start') }]}
              trigger={(props) => <IconButton {...props} icon={MoreVertical} label="More" variant="outline" />}
            />
          </>
        )}
      </PageBar>
      <AsyncView data={accounts.data} isLoading={accounts.isLoading} error={accounts.error && getErrorMessage(accounts.error)} onRetry={() => void accounts.refetch()}>
        {(data) => (data.startDate ? <AccountList data={data} startDate={data.startDate} onEdit={setOpen} /> : <StartAccounts today={data.today} />)}
      </AsyncView>
      {startDate && (open === 'new' || (open && typeof open === 'object')) && <AccountDialog account={open === 'new' ? null : open} today={today} startDate={startDate} onClose={close} />}
      {startDate && sales && open === 'sales' && <SalesDialog accounts={all} sales={sales} today={today} startDate={startDate} onClose={close} />}
      {startDate && open === 'start' && <StartDateDialog today={today} startDate={startDate} onClose={close} />}
    </div>
  );
}

function AccountList({ data: { accounts, sales, total }, startDate, onEdit }: { data: Accounts; startDate: string; onEdit: (account: Account) => void }) {
  const { format } = useMoney();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const change = useChangeAccounts();
  const run = async (action: () => Promise<Accounts>) => {
    try {
      await change.mutateAsync(action);
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error });
    }
  };
  const getsOf = ({ id }: Account) => (sales ? ([['cash', 'Cash'], ['upi', 'UPI'], ['card', 'Card']] as const).filter(([method]) => sales[method] === id).map(([, label]) => label) : []);
  const remove = ({ id, name }: Account) => void confirm({
    title: `Delete ${name}?`, confirmLabel: 'Delete', variant: 'danger', message: 'Nothing used this account yet. Its start balance goes away too.',
    onConfirm: async () => { await run(() => accountsService.remove(id)); toast.success(`${name} is deleted.`); },
  });
  const setActive = ({ id, name }: Account, active: boolean) => void confirm({
    title: active ? `Use ${name} again?` : `Stop using ${name}?`, confirmLabel: active ? 'Use Again' : 'Stop Using',
    message: active ? 'You can choose it again.' : 'It cannot be chosen any more. Its money and history stay.',
    onConfirm: async () => { await run(() => accountsService.setActive(id, active)); toast.success(active ? `${name} is in use again.` : `${name} is not used any more.`); },
  });
  const statementOf = ({ id }: Account) => `${ROUTES.statement}?account=${id}`;
  const actions = (account: Account): MenuItem[] => [
    { label: 'Statement', icon: ScrollText, onSelect: () => void navigate(statementOf(account)) },
    { label: 'Edit', icon: Pencil, onSelect: () => onEdit(account) },
    ...(!account.active ? [{ label: 'Use again', icon: CircleCheck, onSelect: () => setActive(account, true) }] : getsOf(account).length ? [] : [{ label: 'Stop using', icon: CircleOff, onSelect: () => setActive(account, false) }]),
    ...(account.used ? [] : [{ label: 'Delete', icon: Trash2, danger: true, onSelect: () => remove(account) }]),
  ];
  return (
    <>
      <p className="border-b border-line px-4 py-2.5 text-sm text-muted md:px-6">Bills, refunds, register closings, transfers, and approved expenses and income since {formatDay(startDate)} are counted on their own.</p>
      <div className="@container">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th scope="col" className={`${cell} ps-4 md:ps-6`}>Account</th><th scope="col" className={`${amount} hidden @3xl:table-cell`}>Start balance</th>
              <th scope="col" className={`${amount} hidden @xl:table-cell`}>Money in</th><th scope="col" className={`${amount} hidden @xl:table-cell`}>Money out</th><th scope="col" className={amount}>Balance</th>
              <th scope="col" className="w-14 pe-4 md:pe-6"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => {
              const { id, name, kind, last4, active, openingBalance, openedOn, moneyIn, moneyOut, balance } = account;
              const { icon: Icon, label } = ACCOUNT_KINDS[kind];
              const gets = getsOf(account);
              return (
                <tr key={id} className="border-b border-line hover:bg-page">
                  <td className={`${cell} ps-4 md:ps-6`}>
                    <div className="flex gap-3">
                      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-md bg-subtle"><Icon className="size-4" /></span>
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 font-medium break-words"><Link to={statementOf(account)} className="hover:underline">{name}</Link>{!active && <Badge size="sm">Not used</Badge>}</p>
                        <p className="text-xs text-muted">{last4 ? `${label} ··${last4}` : label}{gets.length > 0 && ` · Gets ${gets.join(' and ')} sales`}</p>
                      </div>
                    </div>
                  </td>
                  <td className={`${amount} hidden @3xl:table-cell`}>{format(openingBalance)}<p className="text-xs text-muted">{formatDay(openedOn)}</p></td>
                  <td className={`${amount} hidden @xl:table-cell`}>{format(moneyIn)}</td><td className={`${amount} hidden @xl:table-cell`}>{format(moneyOut)}</td>
                  <td className={cn(amount, 'font-semibold', balance < 0 && 'text-danger')}>{format(balance)}</td>
                  <td className="py-1.5 pe-4 text-end align-top md:pe-6">
                    <DropdownMenu placement="bottom-end" items={actions(account)} trigger={(props) => <IconButton {...props} icon={MoreVertical} label={uiText.actionsFor(name)} variant="ghost" />} />
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="font-semibold">
              <th scope="row" className={`${cell} ps-4 md:ps-6`}>Total</th><td className="hidden @3xl:table-cell" /><td className="hidden @xl:table-cell" /><td className="hidden @xl:table-cell" />
              <td className={cn(amount, total < 0 && 'text-danger')}>{format(total)}</td><td />
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}
