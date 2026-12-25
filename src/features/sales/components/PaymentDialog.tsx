import { useForm, useWatch } from 'react-hook-form';
import { Form, FormActions, FormField, FormSubmitError } from '@/components/form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CurrencyInput, Input, RadioGroup } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { useMoney } from '@/features/onboarding';
import type { PaymentRequest } from '../services/sales.service';
import { cashSuggestions } from '../utils/sales-text';
import { StartIn } from './StartIn';

type Way = 'cash' | 'card' | 'upi' | 'split';
interface Values {
  way: Way | null;
  cash: number | null;
  card: number | null;
  upi: number | null;
  reference: string;
}
const WAYS: { value: Way; label: string }[] = [{ value: 'cash', label: 'Cash' }, { value: 'upi', label: 'UPI' }, { value: 'card', label: 'Card' }, { value: 'split', label: 'Split' }];
/** Without the small errors of adding decimals. */
const exact = (amount: number) => Number(amount.toFixed(3));

function paymentsOf({ way, cash, card, upi, reference }: Values, total: number): PaymentRequest[] {
  if (!total) return [];
  if (way === 'cash') return [{ method: 'cash', amount: cash ?? total, reference: '' }];
  if (way !== 'split') return [{ method: way ?? 'cash', amount: total, reference: reference.trim() }];
  return ([['cash', cash], ['upi', upi], ['card', card]] as const).flatMap(([method, amount]) => (amount ? [{ method, amount, reference: '' }] : []));
}

/** How the customer pays. `onPay` saves the bill; its errors show here. */
export function PaymentDialog({ total, busy, onPay, onClose }: { total: number; busy: boolean; onPay: (payments: PaymentRequest[]) => Promise<void>; onClose: () => void }) {
  const { currency, format } = useMoney();
  const form = useForm<Values>({ defaultValues: { way: 'cash', cash: null, card: null, upi: null, reference: '' } });
  const [way, cash, card, upi] = useWatch({ control: form.control, name: ['way', 'cash', 'card', 'upi'] });
  const given = exact(way === 'split' ? (cash ?? 0) + (card ?? 0) + (upi ?? 0) : way === 'cash' ? (cash ?? total) : total);
  const rest = exact(given - total);
  const money = { currency, min: 0, hideStepper: true } as const;
  return (
    <Modal open onClose={onClose} title="Payment" busy={busy} fullScreenOnMobile initialFocus={total ? -1 : 0}>
      <Form
        form={form}
        onSubmit={async (values) => {
          if (total && rest < 0) throw new FormSubmitError(`${format(-rest)} is still missing.`);
          if (values.way === 'split' && exact((values.card ?? 0) + (values.upi ?? 0)) > total) throw new FormSubmitError('Card and UPI cannot be more than the total.');
          await onPay(paymentsOf(values, total));
        }}
      >
        <p className="rounded-md bg-page px-4 py-3 text-center"><span className="block text-sm text-muted">To pay</span><span className="text-3xl font-semibold tabular-nums">{format(total)}</span></p>
        {total > 0 && <FormField control={form.control} name="way" render={(field) => <RadioGroup {...field} label="Paid by" direction="horizontal" variant="segmented" options={WAYS} />} />}
        {total > 0 && way === 'cash' && (
          <>
            <FormField control={form.control} name="cash" render={(field) => <CurrencyInput {...field} {...money} label="Cash received" helperText="Leave it empty for the exact amount." />} />
            <div className="flex flex-wrap gap-2">
              {[total, ...cashSuggestions(total)].map((amount) => <Button key={amount} variant="outline" size="sm" onClick={() => form.setValue('cash', amount)}>{format(amount)}</Button>)}
            </div>
          </>
        )}
        {total > 0 && way === 'split' && (
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField control={form.control} name="cash" render={(field) => <CurrencyInput {...field} {...money} label="Cash" />} />
            <FormField control={form.control} name="upi" render={(field) => <CurrencyInput {...field} {...money} label="UPI" />} />
            <FormField control={form.control} name="card" render={(field) => <CurrencyInput {...field} {...money} label="Card" />} />
          </div>
        )}
        {(way === 'upi' || way === 'card') && <FormField control={form.control} name="reference" render={(field) => <Input {...field} label="Reference" optionalText="optional" maxLength={50} />} />}
        {total > 0 && way !== 'cash' && <Alert variant="info">Check on your phone or card machine that the money has arrived. Retovix cannot see your bank account.</Alert>}
        {(way === 'cash' || way === 'split') && rest !== 0 && (
          <p role="status" className="flex items-baseline justify-between text-base"><span>{rest > 0 ? 'Change to give back' : 'Still missing'}</span><span className={`text-xl font-semibold tabular-nums ${rest < 0 ? 'text-danger' : ''}`}>{format(Math.abs(rest))}</span></p>
        )}
        {total > 0 && <StartIn focus={() => form.setFocus('cash')} />}
        <FormActions submitLabel="Complete Sale" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
