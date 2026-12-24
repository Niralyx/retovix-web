import { useForm, useWatch } from 'react-hook-form';
import { Form, FormField, FormSection } from '@/components/form';
import { Alert } from '@/components/ui/alert';
import { CurrencySelect, Input, PercentInput, Switch, TimezoneSelect } from '@/components/ui/fields';
import type { CurrencyTaxData } from '../../types/onboarding.types';
import { StepActions } from './StepActions';

interface Props {
  initial: CurrencyTaxData;
  isSaving: boolean;
  onBack: () => void;
  onSave: (values: CurrencyTaxData) => Promise<void>;
}

export function StepCurrencyTax({ initial, isSaving, onBack, onSave }: Props) {
  const form = useForm<CurrencyTaxData>({ defaultValues: initial });
  const taxEnabled = useWatch({ control: form.control, name: 'taxEnabled' });

  return (
    <Form form={form} onSubmit={onSave}>
      <Alert variant="warning" title="Currency locks after your first sale">
        Review your currency and timezone carefully before billing customers. Once the first invoice is saved, currency cannot be changed.
      </Alert>

      <FormSection title="Regional settings" columns={2}>
        <FormField
          control={form.control}
          name="currency"
          rules={{ required: 'Select a currency' }}
          render={(field) => (
            <CurrencySelect
              {...field}
              label="Currency"
              required
              disabled={initial.currencyLocked}
              helperText={initial.currencyLocked ? 'Locked because sales already exist.' : undefined}
            />
          )}
        />
        <FormField
          control={form.control}
          name="timezone"
          rules={{ required: 'Select a timezone' }}
          render={(field) => <TimezoneSelect {...field} label="Timezone" required />}
        />
      </FormSection>

      <FormSection title="Default tax rules" description="Applied to new products unless overridden per item." columns={2}>
        <FormField
          control={form.control}
          name="taxEnabled"
          render={(field) => (
            <Switch
              {...field}
              label="Charge sales tax / GST"
              description="Enable tax lines on checkout and printed receipts."
            />
          )}
        />
        <FormField
          control={form.control}
          name="taxInclusive"
          render={(field) => (
            <Switch
              {...field}
              disabled={!taxEnabled}
              label="Prices include tax"
              description="MRP already includes tax (split out at checkout)."
            />
          )}
        />
        {taxEnabled && (
          <>
            <FormField
              control={form.control}
              name="taxName"
              rules={{ required: 'Enter a tax label' }}
              render={(field) => (
                <Input {...field} label="Tax label" placeholder="e.g. GST or VAT" required />
              )}
            />
            <FormField
              control={form.control}
              name="taxRatePercent"
              rules={{ required: 'Enter the default tax rate' }}
              render={(field) => (
                <PercentInput {...field} label="Default tax rate" placeholder="5" min={0} max={100} required />
              )}
            />
          </>
        )}
      </FormSection>

      <StepActions onBack={onBack} isSaving={isSaving} />
    </Form>
  );
}
