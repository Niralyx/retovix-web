import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Form, FormField, FormFooter, RepeatableFields } from '@/components/form';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Dropdown, EmailInput, MultiDropdown } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { emailRules } from '@/features/auth/utils/auth-rules';
import { SetupLink } from '@/features/organization/components/SetupLink';
import { cn } from '@/lib/cn';
import { asksForStores, roleOptions, storesField, storesOf } from '../components/access-fields';
import { useChangeStaff, useStaff } from '../hooks/useStaff';
import { staffService, type Staff } from '../services/staff.service';

interface InviteValues {
  invites: { email: string; role: string | null; branchIds: string[] }[];
}

/** Sends each person a link to join. Also the last step of the setup. */
export function InviteUsersPage() {
  const staff = useStaff();
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Invite Users · ${appConfig.name}`}</title>
      <header className="flex min-h-header shrink-0 items-center border-b border-line px-4 md:px-6"><h1 className="text-lg font-medium">Invite Users</h1></header>
      <AsyncView data={staff.data} isLoading={staff.isLoading} error={staff.error} onRetry={() => void staff.refetch()}>
        {(data) => <InviteForm staff={data} />}
      </AsyncView>
    </div>
  );
}

function InviteForm({ staff }: { staff: Staff }) {
  const navigate = useNavigate();
  const change = useChangeStaff();
  const person: InviteValues['invites'][number] = { email: '', role: staff.roles.find(({ code }) => code === 'cashier')?.code ?? null, branchIds: [] };
  const form = useForm<InviteValues>({ defaultValues: { invites: [person] } });
  const { control } = form;
  const stores = asksForStores(staff);
  return (
    <Form
      form={form}
      className="flex-1 gap-0"
      onSubmit={async ({ invites }) => {
        await change.mutateAsync(() => staffService.invite(invites.map(({ email, role, branchIds }) => ({ email: email.trim(), role: role ?? '', branchIds: storesOf(branchIds, staff) }))));
        toast.success(invites.length === 1 ? 'The invitation is on its way.' : 'The invitations are on their way.');
        await navigate(ROUTES.users);
      }}
    >
      <div className="flex max-w-5xl flex-col gap-5 px-4 pt-6 pb-32 md:px-6">
        <p className="text-sm text-muted">Each person gets an email with a link that works for 7 days. There they set their own password.</p>
        <RepeatableFields
          control={control} name="invites" label="Team members" itemLabel="Person" newItem={person} min={1} max={20}
          render={(index) => (
            <div className={cn('grid gap-3', stores ? 'md:grid-cols-3' : 'md:grid-cols-2')}>
              <FormField control={control} name={`invites.${index}.email`} rules={{ ...emailRules, required: 'Enter the email' }} render={(field) => <EmailInput {...field} label="Email" required />} />
              <FormField control={control} name={`invites.${index}.role`} rules={{ required: 'Select a role' }} render={(field) => <Dropdown {...field} label="Role" options={roleOptions(staff)} required />} />
              {stores && <FormField control={control} name={`invites.${index}.branchIds`} render={(field) => <MultiDropdown {...field} {...storesField(staff)} />} />}
            </div>
          )}
        />
      </div>
      <FormFooter>
        <Button type="submit" isLoading={change.isPending}>Send Invitations</Button>
        <SetupLink />
      </FormFooter>
    </Form>
  );
}
