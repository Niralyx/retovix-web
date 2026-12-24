import { useForm, useFormState } from 'react-hook-form';
import { Form, FormField, FormSection } from '@/components/form';
import { AddressFields, EmailInput, Input, PhoneInput } from '@/components/ui/fields';
import type { BusinessDetailsData } from '../../types/onboarding.types';
import { StepActions } from './StepActions';

interface Props {
  initial: BusinessDetailsData;
  isSaving: boolean;
  onSave: (values: BusinessDetailsData) => Promise<void>;
}

export function StepBusinessDetails({ initial, isSaving, onSave }: Props) {
  const form = useForm<BusinessDetailsData>({ defaultValues: initial });
  const { errors } = useFormState({ control: form.control });
  const addressErrors = errors.address && {
    country: errors.address.country?.message, state: errors.address.state?.message, city: errors.address.city?.message,
    line1: errors.address.line1?.message, line2: errors.address.line2?.message, postalCode: errors.address.postalCode?.message,
  };

  return (
    <Form form={form} onSubmit={onSave}>
      <FormSection
        title="Business identity & contact"
        description="Printed on customer receipts, tax invoices, and branch headers."
        columns={2}
      >
        <FormField
          control={form.control}
          name="displayName"
          rules={{ required: 'Enter the shop display name' }}
          render={(field) => (
            <Input {...field} label="Display name" placeholder="e.g. Siva Bakery & Sweets" required />
          )}
        />
        <FormField
          control={form.control}
          name="legalName"
          rules={{ required: 'Enter the legal business name' }}
          render={(field) => (
            <Input {...field} label="Legal name" placeholder="e.g. Siva Foods Private Limited" required />
          )}
        />
        <FormField
          control={form.control}
          name="taxNumber"
          render={(field) => (
            <Input
              {...field}
              label="Tax / GSTIN number"
              placeholder="e.g. 33AABCS1429B1ZS"
              helperText="Optional now; required before issuing GST tax invoices."
            />
          )}
        />
        <FormField
          control={form.control}
          name="phone"
          rules={{ required: 'Enter a business phone number' }}
          render={(field) => <PhoneInput {...field} label="Business phone" required clearable />}
        />
        <FormField
          control={form.control}
          name="email"
          rules={{
            required: 'Enter a business contact email',
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email address' },
          }}
          render={(field) => (
            <EmailInput {...field} showIcon clearable label="Business email" placeholder="accounts@yourshop.com" required />
          )}
        />
      </FormSection>

      <FormSection title="Registered address" columns={1}>
        <FormField
          control={form.control}
          name="address"
          render={(field) => (
            <AddressFields
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              {...(addressErrors ? { errors: addressErrors } : {})}
              required
            />
          )}
        />
      </FormSection>

      <StepActions isSaving={isSaving} />
    </Form>
  );
}
