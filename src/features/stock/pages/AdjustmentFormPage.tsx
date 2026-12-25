import { useState } from 'react';
import { X } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { generatePath, useNavigate, useSearchParams } from 'react-router-dom';
import { Form, FormField, FormFooter } from '@/components/form';
import { AsyncView } from '@/components/shared/states';
import { Button, IconButton } from '@/components/ui/button';
import { DatePicker, Dropdown, Input, Textarea } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { useOnboardingWizard } from '@/features/onboarding';
import { AdjustmentLines, emptyLine, type AdjustmentValues } from '../components/AdjustmentLines';
import { REASONS, reasonOf } from '../data/reasons';
import { useChangeStock, useStockOptions } from '../hooks/useStock';
import { stockService, type StockOptions } from '../services/stock.service';

const row = { layout: 'horizontal', className: 'max-w-2xl' } as const;

export function AdjustmentFormPage() {
  const navigate = useNavigate();
  const setup = useOnboardingWizard();
  const options = useStockOptions();
  const queries = [setup, options];
  const close = () => void navigate(setup.data && !setup.data.completed ? ROUTES.gettingStarted : ROUTES.adjustments);
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`New Adjustment · ${appConfig.name}`}</title>
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="text-lg font-medium">New Adjustment</h1>
        <IconButton icon={X} label="Close" className="text-danger" onClick={close} />
      </header>
      <AsyncView data={setup.data && options.data} isLoading={queries.some((query) => query.isLoading)} error={queries.find((query) => query.error)?.error} onRetry={() => queries.forEach((query) => { if (query.isError) void query.refetch(); })}>
        {(ready) => <AdjustmentForm options={ready} currency={setup.data?.currencyTax.currency || appConfig.currency} onClose={close} />}
      </AsyncView>
    </div>
  );
}

function AdjustmentForm({ options: { branches, today }, currency, onClose }: { options: StockOptions; currency: string; onClose: () => void }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const change = useChangeStock();
  /** Saving again after a lost answer does not change the stock twice. */
  const [requestId] = useState(() => crypto.randomUUID());
  const form = useForm<AdjustmentValues>({
    defaultValues: { branchId: branches[0]?.id ?? null, date: today, reason: reasonOf(params.get('reason'))?.value ?? null, reference: '', note: '', lines: [emptyLine] },
  });
  const { control, setValue } = form;
  const reason = useWatch({ control, name: 'reason' });

  const save = async ({ branchId, date, reason: why, reference, note, lines }: AdjustmentValues) => {
    if (!branchId || !date || !why) return;
    const saved = await change.mutateAsync(() => stockService.adjust({
      branchId, date, reason: why, reference: reference.trim(), note: note.trim(),
      lines: lines.map(({ variantId, quantity, unitCost }) => ({ variantId: variantId ?? '', quantity: quantity ?? 0, unitCost: (quantity ?? 0) > 0 ? unitCost : null })),
    }, requestId));
    toast.success(`${saved.number} is saved.`);
    void navigate(generatePath(ROUTES.adjustment, { adjustmentId: saved.id }), { replace: true });
  };

  return (
    <Form form={form} onSubmit={save} className="flex-1 gap-0">
      <div className="flex flex-col gap-5 px-4 pt-6 pb-10 md:px-6">
        {branches.length > 1 && (
          <FormField
            control={control} name="branchId" rules={{ validate: (value) => Boolean(value) || 'Select a store' }}
            render={({ onChange, ...field }) => (
              <Dropdown
                {...field} {...row} label="Store" required options={branches.map(({ id, name }) => ({ value: id, label: name }))}
                onChange={(value) => {
                  onChange(value);
                  // Every store has its own stock.
                  setValue('lines', [emptyLine]);
                }}
              />
            )}
          />
        )}
        <FormField control={control} name="date" rules={{ validate: (value) => Boolean(value) || 'Select a date' }} render={(field) => <DatePicker {...field} {...row} label="Date" required max={today} />} />
        <FormField
          control={control} name="reason" rules={{ validate: (value) => Boolean(value) || 'Select a reason' }}
          render={(field) => <Dropdown {...field} {...row} label="Reason" required placeholder="Select a reason" options={REASONS.map(({ value, label }) => ({ value, label }))} />}
        />
        <FormField control={control} name="reference" render={(field) => <Input {...field} {...row} label="Reference Number" maxLength={50} />} />
        <FormField
          control={control} name="note" rules={{ validate: (value) => reason !== 'other' || Boolean(value.trim()) || 'Write down the reason' }}
          render={(field) => <Textarea {...field} {...row} label="Description" required={reason === 'other'} maxLength={500} />}
        />
        <AdjustmentLines control={control} setValue={setValue} currency={currency} />
      </div>
      <FormFooter>
        <Button type="submit" isLoading={change.isPending}>Save</Button>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
      </FormFooter>
    </Form>
  );
}
