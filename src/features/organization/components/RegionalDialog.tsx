import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { CurrencySelect, TimezoneSelect } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useSaveBusinessProfile } from '../hooks/useBusinessProfile';
import type { BusinessProfile } from '../types/organization.types';

/** Rarely changed and important, so apart from the profile form. */
export function RegionalDialog({ profile, onClose }: { profile: BusinessProfile; onClose: () => void }) {
  const save = useSaveBusinessProfile(profile.tenantId);
  const form = useForm<Record<'currency' | 'timezone', string | null>>({ defaultValues: { currency: profile.currency, timezone: profile.timezone } });
  return (
    <Modal open onClose={onClose} title="Currency and time zone" description="Choose them before your first sale. All prices and reports use them." busy={save.isPending}>
      <Form
        form={form}
        onSubmit={async ({ currency, timezone }) => {
          await save.mutateAsync({ currency: currency ?? '', timezone: timezone ?? '' });
          toast.success('Currency and time zone saved.');
          onClose();
        }}
      >
        <FormField control={form.control} name="currency" rules={{ required: 'Select a currency' }} render={(field) => <CurrencySelect {...field} label="Currency" required />} />
        <FormField control={form.control} name="timezone" rules={{ required: 'Select a time zone' }} render={(field) => <TimezoneSelect {...field} label="Time zone" required />} />
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
