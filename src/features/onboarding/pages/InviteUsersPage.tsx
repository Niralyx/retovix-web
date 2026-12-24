import { useForm } from 'react-hook-form';
import { Form, FormField, FormFooter, RepeatableFields } from '@/components/form';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Dropdown, EmailInput, Input, type Option } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { SetupLink } from '@/features/organization/components/SetupLink';
import { useOnboardingWizard, useSaveOnboarding } from '../hooks/useOnboarding';
import { onboardingService } from '../services/onboarding.service';
import type { OnboardingState, StaffInvitesData } from '../types/onboarding.types';

const ROLES: Option[] = ['Manager', 'Cashier', 'Inventory staff', 'Accountant'].map((role) => ({ value: role, label: role }));

/** The people who will work in the shop. Also the last step of the setup. */
export function InviteUsersPage() {
  const setup = useOnboardingWizard();
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Invite Users · ${appConfig.name}`}</title>
      <header className="flex min-h-header shrink-0 items-center border-b border-line px-4 md:px-6"><h1 className="text-lg font-medium">Invite Users</h1></header>
      <AsyncView data={setup.data} isLoading={setup.isLoading} error={setup.error} onRetry={() => void setup.refetch()}>
        {(state) => <InviteForm state={state} />}
      </AsyncView>
    </div>
  );
}

function InviteForm({ state }: { state: OnboardingState }) {
  const save = useSaveOnboarding();
  const person = { email: '', role: 'Cashier', branchName: state.branch.branchName };
  const form = useForm<StaffInvitesData>({ defaultValues: { invites: state.staffInvites.invites.length ? state.staffInvites.invites : [person] } });
  const { control } = form;
  return (
    <Form
      form={form}
      className="flex-1 gap-0"
      onSubmit={async ({ invites }) => {
        await save.mutateAsync(() => onboardingService.saveInvites(invites));
        toast.success('List saved. No emails were sent.');
      }}
    >
      <div className="flex max-w-5xl flex-col gap-5 px-4 pt-6 pb-32 md:px-6">
        <p className="text-sm text-muted">List your managers and cashiers. We keep the list; invitation emails will follow in a later version.</p>
        <RepeatableFields
          control={control} name="invites" label="Team members" itemLabel="Person" newItem={person} min={1}
          render={(index) => (
            <div className="grid gap-3 md:grid-cols-3">
              <FormField
                control={control} name={`invites.${index}.email`}
                rules={{ required: 'Enter the email', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' } }}
                render={(field) => <EmailInput {...field} label="Email" required />}
              />
              <FormField control={control} name={`invites.${index}.role`} rules={{ required: 'Select a role' }} render={(field) => <Dropdown {...field} label="Role" options={ROLES} required />} />
              <FormField control={control} name={`invites.${index}.branchName`} rules={{ required: 'Enter the branch' }} render={(field) => <Input {...field} label="Branch" required />} />
            </div>
          )}
        />
      </div>
      <FormFooter>
        <Button type="submit" isLoading={save.isPending}>Save</Button>
        <SetupLink />
      </FormFooter>
    </Form>
  );
}
