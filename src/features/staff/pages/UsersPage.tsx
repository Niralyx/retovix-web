import { Mail, MoreVertical, Trash2, UserRoundCog, UserRoundPlus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageBar } from '@/components/layout/page';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, type MenuItem } from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { initialsOf } from '@/features/organization/utils/format';
import { AccessDialog } from '../components/AccessDialog';
import { asksForStores, storesText } from '../components/access-fields';
import { useChangeStaff, useStaff } from '../hooks/useStaff';
import { PlacesLeft, useTrialEnded } from '../components/PlacesLeft';
import { staffService, type Member, type Staff, type StaffInvitation } from '../services/staff.service';

const cell = 'px-3 py-3 text-start align-middle';

/** Everyone who may open this business, and who was invited. */
export function UsersPage() {
  const navigate = useNavigate();
  const staff = useStaff();
  const [editing, setEditing] = useState<Member | null>(null);
  const trialEnded = useTrialEnded();
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Users · ${appConfig.name}`}</title>
      <PageBar title="Users"><Button leftIcon={UserRoundPlus} onClick={() => void navigate(ROUTES.inviteUsers)}>Invite Users</Button></PageBar>
      <AsyncView data={staff.data} isLoading={staff.isLoading} error={staff.error && getErrorMessage(staff.error)} onRetry={() => void staff.refetch()}>
        {(data) => (
          <>
            {(data.places.most !== null || trialEnded) && <div className="border-b border-line px-4 py-2.5 md:px-6"><PlacesLeft staff={data} /></div>}
            <UserTable data={data} onEdit={setEditing} />
            {editing && <AccessDialog member={editing} staff={data} onClose={() => setEditing(null)} />}
          </>
        )}
      </AsyncView>
    </div>
  );
}

const Initials = ({ name }: { name: string }) => <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-subtle text-xs font-semibold text-primary">{initialsOf(name)}</span>;

function UserTable({ data, onEdit }: { data: Staff; onEdit: (member: Member) => void }) {
  const confirm = useConfirm();
  const change = useChangeStaff();
  const stores = asksForStores(data);
  /** The dialog stays open and shows what went wrong. */
  const run = async (work: () => Promise<Staff>) => {
    try {
      await change.mutateAsync(work);
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error });
    }
  };
  const ofMember = (member: Member): MenuItem[] => [
    { label: 'Change access', icon: UserRoundCog, onSelect: () => onEdit(member) },
    {
      label: 'Remove', icon: Trash2, danger: true,
      onSelect: () => void confirm({
        title: `Remove ${member.name}?`, message: 'They can no longer open this business, starting now. Their bills stay.', confirmLabel: 'Remove', variant: 'danger',
        onConfirm: () => run(() => staffService.remove(member.id)),
      }),
    },
  ];
  const ofInvitation = ({ id, email }: StaffInvitation): MenuItem[] => [
    {
      label: 'Send again', icon: Mail,
      onSelect: () => change.mutate(() => staffService.resend(id), { onSuccess: () => void toast.success(`A new invitation was sent to ${email}.`), onError: (error) => void toast.error(getErrorMessage(error)) }),
    },
    {
      label: 'Withdraw', icon: Trash2, danger: true,
      onSelect: () => void confirm({
        title: 'Withdraw this invitation?', message: `The link sent to ${email} stops working.`, confirmLabel: 'Withdraw', variant: 'danger', onConfirm: () => run(() => staffService.withdraw(id)),
      }),
    },
  ];
  const actions = (name: string, items: MenuItem[]) => (
    <DropdownMenu
      placement="bottom-end" items={items}
      trigger={(props) => (
        <button type="button" {...props} aria-label={uiText.actionsFor(name)} className="grid size-control place-items-center rounded-md hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
          <MoreVertical aria-hidden className="size-4" />
        </button>
      )}
    />
  );
  const access = ({ roleName, branchIds }: Member | StaffInvitation) => (
    <>
      <td className={cell}>{roleName}{stores && <span className="block text-xs text-muted md:hidden">{storesText(branchIds, data)}</span>}</td>
      {stores && <td className={`${cell} hidden md:table-cell`}>{storesText(branchIds, data)}</td>}
    </>
  );
  return (
    <table className="w-full text-sm">
      <thead className="border-b border-line text-xs text-muted">
        <tr>
          <th scope="col" className={`${cell} ps-4 md:ps-6`}>User</th><th scope="col" className={cell}>Role</th>{stores && <th scope="col" className={`${cell} hidden md:table-cell`}>Stores</th>}
          <th scope="col" className={`${cell} hidden sm:table-cell`}>Status</th><th scope="col" className="w-14"><span className="sr-only">{uiText.actions}</span></th>
        </tr>
      </thead>
      <tbody>
        {data.members.map((member) => (
          <tr key={member.id} className="border-b border-line hover:bg-page">
            <td className={`${cell} ps-4 break-words md:ps-6`}>
              <span className="flex items-center gap-3">
                <Initials name={member.name} />
                <span className="min-w-0"><span className="font-medium">{member.name}</span>{member.self && ' (you)'}<span className="block text-xs break-all text-muted">{member.email}</span></span>
              </span>
            </td>
            {access(member)}
            <td className={`${cell} hidden sm:table-cell`}><Badge variant="success">Active</Badge></td>
            <td className="py-2">{member.changeable && actions(member.name, ofMember(member))}</td>
          </tr>
        ))}
        {data.invitations.map((invitation) => {
          const status = <Badge variant={invitation.expired ? 'warning' : 'info'}>{invitation.expired ? 'Invitation expired' : 'Invited'}</Badge>;
          return (
            <tr key={invitation.id} className="border-b border-line hover:bg-page">
              <td className={`${cell} ps-4 md:ps-6`}>
                <span className="flex items-center gap-3">
                  <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-md border border-dashed border-control-line text-muted"><Mail className="size-4" /></span>
                  <span className="min-w-0"><span className="font-medium break-all">{invitation.email}</span><span className="mt-1 block sm:hidden">{status}</span></span>
                </span>
              </td>
              {access(invitation)}
              <td className={`${cell} hidden sm:table-cell`}>{status}{!invitation.expired && <p className="mt-1 text-xs text-muted">Until {formatMoment(invitation.expiresAt)}</p>}</td>
              <td className="py-2">{invitation.changeable && actions(invitation.email, ofInvitation(invitation))}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
