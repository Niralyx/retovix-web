import { Undo2 } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { generatePath, useNavigate, useParams } from 'react-router-dom';
import { Form, FormBody, FormField, FormFooter, FormGrid, FormSection, FormSubmitError, Preview } from '@/components/form';
import { PageBar } from '@/components/layout/page';
import { Slip, SlipPart, SlipRow } from '@/components/shared/receipt';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dropdown, Input, NumberInput, RadioGroup } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { useMoney } from '@/features/onboarding';
import { useRegisters } from '@/features/registers';
import { ApiError, getErrorMessage } from '@/services/api-error';
import { useReturnQuote, useSale, useSaveReturn } from '../hooks/useSales';
import type { PaymentMethod, Sale, Totals } from '../services/sales.service';
import { formatQuantity, METHOD_LABELS, signed } from '../utils/sales-text';

interface Values {
  /** In the order of the bill. */
  lines: { quantity: number | null; condition: 'good' | 'damaged' | null }[];
  reason: string;
  method: PaymentMethod | null;
  reference: string;
  sessionId: string | null;
}

/** Choose what comes back of a bill, and how the money is paid back. */
export function ReturnFormPage() {
  const { saleId = '' } = useParams();
  const sale = useSale(saleId);
  const registers = useRegisters();
  const data = sale.data && registers.data && { sale: sale.data, open: registers.data.registers.flatMap(({ name, session }) => (session ? [{ value: session.id, label: name }] : [])) };
  const error = sale.error ?? registers.error;
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Return · ${appConfig.name}`}</title>
      <PageBar title={`Return${sale.data ? ` for ${sale.data.number}` : ''}`} backTo={{ to: generatePath(ROUTES.invoice, { saleId }), label: 'Back to the invoice' }} />
      <AsyncView data={data} isLoading={sale.isLoading || registers.isLoading} error={error && getErrorMessage(error)} onRetry={() => void Promise.all([sale.refetch(), registers.refetch()])}>
        {(ready) => <ReturnContent key={ready.sale.id} {...ready} />}
      </AsyncView>
    </div>
  );
}

function ReturnContent({ sale, open }: { sale: Sale; open: { value: string; label: string }[] }) {
  const navigate = useNavigate();
  if (!open.length) {
    return <div className="p-4 md:p-6"><EmptyState title="No register is open" description="The money is paid back from a register. Open one first." action={<Button onClick={() => void navigate(ROUTES.registers)}>Go to POS Registers</Button>} /></div>;
  }
  if (sale.cancelled) return <div className="p-4 md:p-6"><EmptyState icon={Undo2} title="This bill is cancelled" description="Its goods and its money went back already." /></div>;
  if (!sale.lines.some(({ quantity, returned, returnable }) => returnable && quantity > returned)) {
    return <div className="p-4 md:p-6"><EmptyState icon={Undo2} title="Nothing is left to return" description="All items of this bill came back already, or cannot be returned." /></div>;
  }
  return <ReturnForm sale={sale} open={open} />;
}

function ReturnForm({ sale, open }: { sale: Sale; open: { value: string; label: string }[] }) {
  const navigate = useNavigate();
  const { format } = useMoney();
  const save = useSaveReturn(sale.id);
  /** Saving again after a lost answer does not pay back twice. */
  const [requestId] = useState(() => crypto.randomUUID());
  const form = useForm<Values>({
    defaultValues: { lines: sale.lines.map(() => ({ quantity: null, condition: 'good' })), reason: '', method: sale.payments[0]?.method ?? 'cash', reference: '', sessionId: open.length === 1 ? (open[0]?.value ?? null) : null },
  });
  const [lines, method] = useWatch({ control: form.control, name: ['lines', 'method'] });
  const left = ({ quantity, returned, returnable }: Sale['lines'][number]) => (returnable ? Number((quantity - returned).toFixed(3)) : 0);
  /** Those that come back, with their place on the bill. */
  const chosen = sale.lines.flatMap(({ variantId, ...line }, at) => {
    const { quantity = null, condition = 'good' } = lines[at] ?? {};
    return quantity ? [{ at, tooMany: quantity > left({ variantId, ...line }), variantId, quantity, restock: condition !== 'damaged' }] : [];
  });
  const request = chosen.length && chosen.every(({ tooMany }) => !tooMany) ? chosen.map(({ variantId, quantity, restock }) => ({ variantId, quantity, restock })) : null;
  const quote = useReturnQuote(sale.id, request);
  const total = request ? quote.data?.total : undefined;
  const ready = total !== undefined && !quote.isFetching && !quote.isPlaceholderData && !quote.error;

  const submit = async ({ reason, reference, sessionId }: Values) => {
    if (!chosen.length) throw new FormSubmitError('Enter how many of an item come back.');
    if (!request || !ready || total === undefined) throw new FormSubmitError('Wait until the refund is calculated.');
    try {
      const saved = await save.mutateAsync({ request: { sessionId: sessionId ?? '', lines: request, reason: reason.trim(), method: method ?? 'cash', reference: reference.trim(), expectedTotal: total }, requestId });
      toast.success(saved.refund ? `Give back ${format(saved.refund.amount)} by ${METHOD_LABELS[saved.refund.method]}.` : 'The return is saved.');
      void navigate(generatePath(ROUTES.return, { returnId: saved.id }), { replace: true });
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      // The server counts only the lines that were sent.
      const fields = Object.entries(error.fieldErrors).map(([field, message]) => [field.replace(/^lines\.(\d+)\.\w+$/, (_, i: string) => `lines.${chosen[Number(i)]?.at ?? 0}.quantity`), message]);
      throw new FormSubmitError(getErrorMessage(error), Object.fromEntries(fields) as Record<string, string>);
    }
  };

  return (
    <Form form={form} onSubmit={submit} className="flex-1 gap-0">
      <FormBody preview={<RefundSlip sale={sale} chosen={chosen} refund={request ? quote.data : undefined} method={method ?? 'cash'} />}>
      <FormSection>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">What comes back?</h2>
          <Button variant="outline" size="sm" onClick={() => sale.lines.forEach((line, i) => form.setValue(`lines.${i}.quantity`, left(line) || null))}>Return all</Button>
        </div>
        <ul className="rounded-md border border-line">
          {sale.lines.map((line, i) => {
            const rest = left(line);
            const { variantId, name, unit, quantity, returned, returnable, counted, price, decimals } = line;
            return (
              <li key={variantId} className="flex flex-col gap-3 border-b border-line p-3 last:border-b-0 md:flex-row md:items-start md:p-4">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-medium break-words">{name}</p>
                  <p className="text-muted">{formatQuantity(quantity)} {unit} × {format(price)}{returned > 0 && ` · ${formatQuantity(returned)} returned already`}</p>
                </div>
                {rest > 0 ? (
                  <div className="flex flex-wrap items-start gap-3">
                    <FormField
                      control={form.control} name={`lines.${i}.quantity`} rules={{ validate: (value) => !value || value <= rest || `Only ${formatQuantity(rest)} can be returned` }}
                      render={(field) => <NumberInput {...field} label={`Quantity of ${name} to return`} hideLabel placeholder="0" min={0} max={rest} precision={decimals} align="end" className="w-40" />}
                    />
                    {counted && Boolean(lines[i]?.quantity) && (
                      <FormField
                        control={form.control} name={`lines.${i}.condition`}
                        render={(field) => <RadioGroup {...field} label={`Condition of ${name}`} hideLabel className="w-56" direction="horizontal" variant="segmented" options={[{ value: 'good', label: 'Restock' }, { value: 'damaged', label: 'Damaged' }]} />}
                      />
                    )}
                  </div>
                ) : <p className="text-sm text-muted">{returnable ? 'All returned' : 'Cannot be returned'}</p>}
              </li>
            );
          })}
        </ul>
      </FormSection>
      <FormSection title="Refund">
        <FormGrid>
        <FormField control={form.control} name="reason" rules={{ validate: (value) => Boolean(value.trim()) || 'Write down the reason' }} render={(field) => <Input {...field} label="Reason" placeholder="e.g. Wrong size" maxLength={200} required />} />
        {open.length > 1 && <FormField control={form.control} name="sessionId" rules={{ validate: (value) => Boolean(value) || 'Select a register' }} render={(field) => <Dropdown {...field} label="Paid back from" options={open} required />} />}
        <FormField control={form.control} name="method" render={(field) => <RadioGroup {...field} label="Pay back by" direction="horizontal" variant="segmented" options={(['cash', 'upi', 'card'] as const).map((value) => ({ value, label: METHOD_LABELS[value] }))} />} />
        {method !== 'cash' && <FormField control={form.control} name="reference" render={(field) => <Input {...field} label="Reference" placeholder="Transaction number" optionalText="optional" maxLength={50} />} />}
        </FormGrid>
      {method !== 'cash' && <Alert variant="info">Send the money yourself with your {method === 'upi' ? 'UPI app' : 'card machine'}. Retovix only writes it down.</Alert>}
      {quote.error && <Alert variant="error" action={<Button variant="outline" size="sm" onClick={() => void quote.refetch()}>Try again</Button>}>{(quote.error instanceof ApiError && Object.values(quote.error.fieldErrors)[0]) || getErrorMessage(quote.error)}</Alert>}
        </FormSection>
      </FormBody>
      <FormFooter>
        <Button type="submit" isLoading={save.isPending}>Save Return</Button>
        <Button variant="outline" onClick={() => void navigate(generatePath(ROUTES.invoice, { saleId: sale.id }))}>Cancel</Button>
        <p role="status" className="ms-auto text-sm text-muted">Refund <span className="ms-1 text-xl font-semibold text-foreground tabular-nums">{format(total ?? 0)}</span></p>
      </FormFooter>
    </Form>
  );
}

interface RefundSlipProps {
  sale: Sale;
  chosen: { variantId: string; quantity: number; restock: boolean }[];
  /** From the server. Undefined until something is chosen. */
  refund: Totals | undefined;
  method: PaymentMethod;
}

/** The credit note as it will be printed. */
function RefundSlip({ sale: { number, lines }, chosen, refund, method }: RefundSlipProps) {
  const { format } = useMoney();
  return (
    <Preview title="The credit note">
      <Slip>
        <p className="text-base font-semibold">Credit Note</p>
        <p className="text-muted">For bill {number}</p>
        <SlipPart>
          {chosen.map(({ variantId, quantity, restock }) => {
            const line = lines.find((sold) => sold.variantId === variantId);
            return line && <p key={variantId} className="break-words">{formatQuantity(quantity)} {line.unit} {line.name}<span className="block text-xs text-muted">{restock ? 'Goes back to the shelf' : 'Damaged, stays out of the stock'}</span></p>;
          })}
          {!chosen.length && <p className="text-muted">Nothing chosen yet</p>}
        </SlipPart>
        {refund && (
          <SlipPart>
            {refund.discount > 0 && <SlipRow name="Discount" value={`-${format(refund.discount)}`} />}
            {refund.tax > 0 && <SlipRow name={refund.taxInclusive ? 'Tax in the refund' : 'Tax'} value={format(refund.tax)} />}
            {refund.rounding !== 0 && <SlipRow name="Round off" value={signed(refund.rounding, format)} />}
            <SlipRow name={METHOD_LABELS[method]} value={format(refund.total)} strong />
          </SlipPart>
        )}
      </Slip>
    </Preview>
  );
}
