import { useForm, useWatch } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { CurrencyInput, PercentInput, RadioGroup } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { useMoney } from '@/features/onboarding';
import type { Discount } from '../services/sales.service';
import { StartIn } from './StartIn';

interface DiscountDialogProps {
  /** What it is for: "the bill" or the name of an item. */
  target: string;
  value: Discount | null;
  /** The amount it is taken from. */
  amount: number;
  /** The most this person may give, in percent. Null: no limit. */
  limit: number | null;
  onSave: (discount: Discount | null) => void;
  onClose: () => void;
}

export function DiscountDialog({ target, value: saved, amount, limit, onSave, onClose }: DiscountDialogProps) {
  const { currency, format } = useMoney();
  const form = useForm<{ type: Discount['type'] | null; value: number | null }>({ defaultValues: { type: saved?.type ?? 'percent', value: saved?.value ?? null } });
  const percent = useWatch({ control: form.control, name: 'type' }) !== 'amount';
  /** Rounded like the server does it. */
  const most = limit === null ? amount : Math.min(amount, Math.round(amount * limit + 1e-6) / 100);
  const help = limit === null ? 'Leave it empty for no discount.' : `You can give at most ${percent ? `${limit}%` : format(most)}. Leave it empty for no discount.`;
  const problem = (value: number | null) => {
    if (!value) return true;
    if (value > (percent ? 100 : amount)) return percent ? 'Enter 0 to 100 percent' : `It cannot be more than ${format(amount)}`;
    return limit === null || value <= (percent ? limit : most) || `You can give at most ${percent ? `${limit}%` : format(most)}`;
  };
  return (
    <Modal open onClose={onClose} title={`Discount on ${target}`} size="sm" initialFocus={-1}>
      <Form
        form={form}
        onSubmit={({ value }) => {
          onSave(value ? { type: percent ? 'percent' : 'amount', value } : null);
          onClose();
        }}
      >
        <FormField control={form.control} name="type" render={(field) => <RadioGroup {...field} label="Discount in" direction="horizontal" variant="segmented" options={[{ value: 'percent', label: 'Percent' }, { value: 'amount', label: 'Amount' }]} />} />
        <FormField
          control={form.control} name="value"
          rules={{ validate: problem }}
          render={(field) => (percent ? <PercentInput {...field} label="Discount" precision={2} min={0} hideStepper helperText={help} />
            : <CurrencyInput {...field} label="Discount" currency={currency} min={0} hideStepper helperText={help} />)}
        />
        <StartIn focus={() => form.setFocus('value')} />
        <FormActions submitLabel="Apply" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
