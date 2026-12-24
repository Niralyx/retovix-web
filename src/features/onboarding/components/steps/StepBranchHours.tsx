import { useForm } from 'react-hook-form';
import { Form, FormField, FormSection } from '@/components/form';
import { CheckboxGroup, Input, PhoneInput, TimePicker, type Option } from '@/components/ui/fields';
import type { BranchHoursData } from '../../types/onboarding.types';
import { StepActions } from './StepActions';

const DAY_OPTIONS: Option<string>[] = [
  { value: 'mon', label: 'Mon' },
  { value: 'tue', label: 'Tue' },
  { value: 'wed', label: 'Wed' },
  { value: 'thu', label: 'Thu' },
  { value: 'fri', label: 'Fri' },
  { value: 'sat', label: 'Sat' },
  { value: 'sun', label: 'Sun' },
];

interface Props {
  initial: BranchHoursData;
  isSaving: boolean;
  onBack: () => void;
  onSave: (values: BranchHoursData) => Promise<void>;
}

export function StepBranchHours({ initial, isSaving, onBack, onSave }: Props) {
  const form = useForm<BranchHoursData>({ defaultValues: initial });

  return (
    <Form form={form} onSubmit={onSave}>
      <FormSection
        title="First branch & invoice prefix"
        description="Invoice numbers use your short branch code (e.g. CHE1/26-27/00001)."
        columns={2}
      >
        <FormField
          control={form.control}
          name="branchName"
          rules={{ required: 'Enter the branch name' }}
          render={(field) => (
            <Input {...field} label="Branch name" placeholder="e.g. Chennai Main Bakery" required />
          )}
        />
        <FormField
          control={form.control}
          name="branchCode"
          rules={{
            required: 'Enter a short branch code',
            pattern: { value: /^[A-Z0-9]{2,6}$/, message: 'Use 2-6 uppercase letters or digits' },
          }}
          render={(field) => (
            <Input
              {...field}
              onChange={(e) => field.onChange(e.target.value.toUpperCase())}
              label="Branch code"
              placeholder="e.g. CHE1"
              maxLength={6}
              required
            />
          )}
        />
        <FormField
          control={form.control}
          name="branchPhone"
          render={(field) => <PhoneInput {...field} label="Branch phone" clearable />}
        />
      </FormSection>

      <FormSection title="Working hours" columns={2}>
        <FormField
          control={form.control}
          name="openTime"
          rules={{ required: 'Choose opening time' }}
          render={(field) => <TimePicker {...field} label="Opening time" required />}
        />
        <FormField
          control={form.control}
          name="closeTime"
          rules={{ required: 'Choose closing time' }}
          render={(field) => <TimePicker {...field} label="Closing time" required />}
        />
      </FormSection>

      <FormSection title="Open days" columns={1}>
        <FormField
          control={form.control}
          name="workingDays"
          rules={{ validate: (days) => (days.length > 0 ? true : 'Select at least one open day') }}
          render={(field) => (
            <CheckboxGroup
              {...field}
              label="Working days"
              options={DAY_OPTIONS}
              direction="horizontal"
              required
            />
          )}
        />
      </FormSection>

      <StepActions onBack={onBack} isSaving={isSaving} />
    </Form>
  );
}
