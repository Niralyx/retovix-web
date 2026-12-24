import { useForm } from 'react-hook-form';
import { Form, FormField, RepeatableFields } from '@/components/form';
import { Alert } from '@/components/ui/alert';
import { Dropdown, EmailInput, Input, type Option } from '@/components/ui/fields';
import type { StaffInvitesData } from '../../types/onboarding.types';
import { StepActions } from './StepActions';

const ROLE_OPTIONS: Option<string>[] = [
  { value: 'Manager', label: 'Manager' },
  { value: 'Cashier', label: 'Cashier' },
  { value: 'Inventory staff', label: 'Inventory staff' },
  { value: 'Accountant', label: 'Accountant' },
];

interface Props {
  initial: StaffInvitesData;
  defaultBranch: string;
  isSaving: boolean;
  onBack: () => void;
  onSkip: () => void;
  onSave: (values: StaffInvitesData) => Promise<void>;
}

export function StepInviteStaff({ initial, defaultBranch, isSaving, onBack, onSkip, onSave }: Props) {
  const form = useForm<StaffInvitesData>({ defaultValues: initial });

  return (
    <Form form={form} onSubmit={(values) => onSave({ ...values, skipped: false })}>
      <Alert variant="info" title="Final step (optional)">
        Invite cashiers or branch managers now by email, or finish setup and invite your team anytime from Staff &amp; Invitations.
      </Alert>

      <RepeatableFields
        control={form.control}
        name="invites"
        label="Staff invitations"
        itemLabel="Team member"
        newItem={{ email: '', role: 'Cashier', branchName: defaultBranch }}
        min={0}
        render={(index) => (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField
              control={form.control}
              name={`invites.${index}.email`}
              rules={{
                required: 'Enter staff email',
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email' },
              }}
              render={(f) => <EmailInput {...f} showIcon clearable label="Staff email" placeholder="cashier@yourshop.com" required />}
            />
            <FormField
              control={form.control}
              name={`invites.${index}.role`}
              rules={{ required: 'Select a role' }}
              render={(f) => <Dropdown {...f} label="Role" options={ROLE_OPTIONS} required />}
            />
            <FormField
              control={form.control}
              name={`invites.${index}.branchName`}
              rules={{ required: 'Enter branch' }}
              render={(f) => <Input {...f} label="Allowed branch" placeholder={defaultBranch} required />}
            />
          </div>
        )}
      />

      <StepActions
        onBack={onBack}
        onSkip={onSkip}
        submitLabel="Finish & open dashboard"
        isSaving={isSaving}
      />
    </Form>
  );
}
