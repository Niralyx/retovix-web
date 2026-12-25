import { ChevronLeft } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Form, FormField, FormSubmitError } from '@/components/form';
import { Alert } from '@/components/ui/alert';
import { Button, IconButton } from '@/components/ui/button';
import { CurrencyInput, Input, RadioGroup } from '@/components/ui/fields';
import { useMoney } from '@/features/onboarding';
import type { PaymentRequest } from '../services/sales.service';
import { dialogIsOpen } from '../hooks/useFunctionKey';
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

/** How the customer pays, in the place of the items, with the bill beside it. `onPay` saves the bill; its errors show here. */
export function PaymentPanel({ total, busy, onPay, onClose }: { total: number; busy: boolean; onPay: (payments: PaymentRequest[]) => Promise<void>; onClose: () => void }) {
  const { currency, format } = useMoney();
  const form = useForm<Values>({ defaultValues: { way: 'cash', cash: null, card: null, upi: null, reference: '' } });
  const [way, cash, card, upi] = useWatch({ control: form.control, name: ['way', 'cash', 'card', 'upi'] });
  const given = exact(way === 'split' ? (cash ?? 0) + (card ?? 0) + (upi ?? 0) : way === 'cash' ? (cash ?? total) : total);
  const rest = exact(given - total);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !busy && !dialogIsOpen()) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [busy, onClose]);
  const money = { currency, min: 0, hideStepper: true } as const;
  return (
    <section ref={panel} aria-labelledby="payment" className="min-h-0 scrollbar-slim flex-1 overflow-y-auto bg-surface">
      <div className="mx-auto w-full max-w-xl p-4 md:py-8">
        <div className="mb-4 flex items-center gap-1">
          <IconButton icon={ChevronLeft} label="Back to the bill" className="-ms-2" disabled={busy} onClick={onClose} />
          <h2 id="payment" className="text-lg font-semibold">Payment</h2>
        </div>
        <Form
          form={form}
          onSubmit={async (values) => {
            if (total && rest < 0) throw new FormSubmitError(`${format(-rest)} is still missing.`);
            if (values.way === 'split' && exact((values.card ?? 0) + (values.upi ?? 0)) > total) throw new FormSubmitError('Card and UPI cannot be more than the total.');
            await onPay(paymentsOf(values, total));
          }}
        >
          <p><span className="block text-sm text-muted">To pay</span><span className="text-5xl font-semibold tracking-tight break-words tabular-nums">{format(total)}</span></p>
          {total > 0 && <FormField control={form.control} name="way" render={(field) => <RadioGroup {...field} label="Paid by" direction="horizontal" variant="segmented" options={WAYS} />} />}
          {total > 0 && way === 'cash' && (
            <>
              <FormField control={form.control} name="cash" render={(field) => <CurrencyInput {...field} {...money} label="Cash received" placeholder={format(total).replace(/[^\d.,]/g, '')} helperText="Leave it empty for the exact amount." />} />
              <div className="flex flex-wrap gap-2">
                {[total, ...cashSuggestions(total)].map((amount) => <Button key={amount} variant="outline" size="lg" className="tabular-nums" onClick={() => form.setValue('cash', amount)}>{format(amount)}</Button>)}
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
          {(way === 'upi' || way === 'card') && <FormField control={form.control} name="reference" render={(field) => <Input {...field} label="Reference" placeholder="Transaction number" optionalText="optional" maxLength={50} />} />}
          {total > 0 && way !== 'cash' && <Alert variant="info">Check on your phone or card machine that the money has arrived. Retovix cannot see your bank account.</Alert>}
          {(way === 'cash' || way === 'split') && rest !== 0 && (
            <p role="status" className="flex items-baseline justify-between border-y border-dashed border-control-line py-3 text-base"><span>{rest > 0 ? 'Change to give back' : 'Still missing'}</span><span className={`text-3xl font-semibold tracking-tight tabular-nums ${rest < 0 ? 'text-danger' : ''}`}>{format(Math.abs(rest))}</span></p>
          )}
          <StartIn focus={() => (total ? form.setFocus('cash') : panel.current?.querySelector<HTMLElement>('[type=submit]')?.focus())} />
          <Button type="submit" size="lg" fullWidth isLoading={busy} className="h-14 text-xl font-semibold">Complete Sale</Button>
        </Form>
      </div>
    </section>
  );
}
