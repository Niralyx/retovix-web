import { useForm } from 'react-hook-form';
import { Form, FormField, RepeatableFields } from '@/components/form';
import { Alert } from '@/components/ui/alert';
import { CurrencyInput, Input, NumberInput } from '@/components/ui/fields';
import type { OpeningStockData } from '../../types/onboarding.types';
import { StepActions } from './StepActions';

interface Props {
  initial: OpeningStockData;
  currency: string;
  isSaving: boolean;
  onBack: () => void;
  onSkip: () => void;
  onSave: (values: OpeningStockData) => Promise<void>;
}

export function StepOpeningStock({ initial, currency, isSaving, onBack, onSkip, onSave }: Props) {
  const form = useForm<OpeningStockData>({ defaultValues: initial });

  return (
    <Form form={form} onSubmit={(values) => onSave({ ...values, skipped: false })}>
      <Alert variant="info" title="Optional step">
        Enter starting shelf quantities and average unit cost for your first branch, or skip and receive stock later via Purchase Orders.
      </Alert>

      <RepeatableFields
        control={form.control}
        name="items"
        label="Opening stock items"
        itemLabel="Stock entry"
        newItem={{ sku: '', name: '', quantity: null, unitCost: null }}
        min={0}
        render={(index) => (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <FormField
              control={form.control}
              name={`items.${index}.sku`}
              rules={{ required: 'Enter SKU' }}
              render={(f) => <Input {...f} label="SKU" placeholder="BAK-101" required />}
            />
            <FormField
              control={form.control}
              name={`items.${index}.name`}
              rules={{ required: 'Enter product name' }}
              render={(f) => <Input {...f} label="Item name" placeholder="Butter Croissant" required />}
            />
            <FormField
              control={form.control}
              name={`items.${index}.quantity`}
              rules={{ required: 'Enter quantity' }}
              render={(f) => <NumberInput {...f} label="Opening qty" placeholder="25" min={0} required />}
            />
            <FormField
              control={form.control}
              name={`items.${index}.unitCost`}
              rules={{ required: 'Enter unit cost' }}
              render={(f) => <CurrencyInput {...f} currency={currency} label="Unit cost" placeholder="0.00" required />}
            />
          </div>
        )}
      />

      <StepActions onBack={onBack} onSkip={onSkip} isSaving={isSaving} />
    </Form>
  );
}
