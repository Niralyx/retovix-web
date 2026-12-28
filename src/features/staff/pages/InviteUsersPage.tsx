import { useForm, useWatch, type Control } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Form, FormBody, FormField, FormFooter, FormSection, Preview, RepeatableFields } from '@/components/form';
import { PageBar } from '@/components/layout/page';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Dropdown, EmailInput, MultiDropdown } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { emailRules } from '@/features/auth/utils/auth-rules';
import { SetupLink } from '@/features/organization/components/SetupLink';
import { cn } from '@/lib/cn';
import { asksForStores, roleOptions, storesField, storesOf, storesText } from '../components/access-fields';
import { PlacesLeft, placesLeft, useTrialEnded } from '../components/PlacesLeft';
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
      <PageBar title="Invite Users" backTo={{ to: ROUTES.users, label: 'Back to users' }} />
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
  const left = placesLeft(staff);
  const trialEnded = useTrialEnded();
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
      <FormBody preview={<Access control={control} staff={staff} />}>
        <FormSection title="Who works with you?" description="Each person gets an email with a link that works for 7 days. There they set their own password.">
        <PlacesLeft staff={staff} />
        <RepeatableFields
          control={control} name="invites" label="Team members" itemLabel="Person" newItem={person} min={1} max={Math.max(1, Math.min(20, left ?? 20))}
          render={(index) => (
            <div className={cn('grid gap-3 @xl:grid-cols-2', stores && '@3xl:grid-cols-3')}>
              <FormField control={control} name={`invites.${index}.email`} rules={{ ...emailRules, required: 'Enter the email' }} render={(field) => <EmailInput {...field} label="Email" required />} />
              <FormField control={control} name={`invites.${index}.role`} rules={{ required: 'Select a role' }} render={(field) => <Dropdown {...field} label="Role" options={roleOptions(staff)} required />} />
              {stores && <FormField control={control} name={`invites.${index}.branchIds`} render={(field) => <MultiDropdown {...field} {...storesField(staff)} />} />}
            </div>
          )}
        />
        </FormSection>
      </FormBody>
      <FormFooter>
        <Button type="submit" isLoading={change.isPending} disabled={left === 0 || trialEnded}>Send Invitations</Button>
        <SetupLink />
      </FormFooter>
    </Form>
  );
}

/** What each invited person may do, in words. */
function Access({ control, staff }: { control: Control<InviteValues>; staff: Staff }) {
  const invites = useWatch({ control, name: 'invites' });
  return (
    <Preview title="What they may do">
      <ul className="flex flex-col gap-2">
        {invites.map(({ email, role, branchIds }, i) => {
          const chosen = staff.roles.find(({ code }) => code === role);
          return (
            // The people have no id before they are saved, and nothing here keeps a state.
            <li key={i} className="rounded-md bg-surface p-4 text-sm">
              <p className="font-medium break-all">{email.trim() || `Person ${i + 1}`}</p>
              <p className="mt-1 text-muted">{chosen ? `${chosen.name}: ${chosen.description}` : 'No role chosen yet'}</p>
              {asksForStores(staff) && <p className="mt-1 text-muted">Stores: {storesText(storesOf(branchIds, staff), staff)}</p>}
            </li>
          );
        })}
      </ul>
    </Preview>
  );
}
