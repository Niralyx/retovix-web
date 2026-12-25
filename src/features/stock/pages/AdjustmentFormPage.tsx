import { useState } from 'react';
import { X } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { generatePath, useNavigate, useSearchParams } from 'react-router-dom';
import { Form, FormField, FormFooter, FormGrid, FormSection, fullRow } from '@/components/form';
import { PageBar } from '@/components/layout/page';
import { AsyncView } from '@/components/shared/states';
import { Button, IconButton } from '@/components/ui/button';
import { DatePicker, Dropdown, Input, Textarea } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { useMoney, useSettingUp } from '@/features/onboarding';
import { AdjustmentLines, emptyLine, type AdjustmentValues } from '../components/AdjustmentLines';
import { REASONS, reasonOf } from '../data/reasons';
import { useChangeStock, useStockOptions } from '../hooks/useStock';
import { stockService, type StockOptions } from '../services/stock.service';

export function AdjustmentFormPage() {
  const navigate = useNavigate();
  const settingUp = useSettingUp();
  const { currency } = useMoney();
  const options = useStockOptions();
  const close = () => void navigate(settingUp ? ROUTES.gettingStarted : ROUTES.adjustments);
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`New Adjustment · ${appConfig.name}`}</title>
      <PageBar title="New Adjustment"><IconButton icon={X} label="Close" onClick={close} /></PageBar>
      <AsyncView data={options.data} isLoading={options.isLoading} error={options.error} onRetry={() => void options.refetch()}>
        {(ready) => <AdjustmentForm options={ready} currency={currency} onClose={close} />}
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
      <div className="@container divide-y divide-line px-4 pb-6 md:px-6">
        <FormSection>
          <FormGrid className="@4xl:grid-cols-3">
        {branches.length > 1 && (
          <FormField
            control={control} name="branchId" rules={{ validate: (value) => Boolean(value) || 'Select a store' }}
            render={({ onChange, ...field }) => (
              <Dropdown
                {...field} label="Store" required options={branches.map(({ id, name }) => ({ value: id, label: name }))}
                onChange={(value) => {
                  onChange(value);
                  // Every store has its own stock.
                  setValue('lines', [emptyLine]);
                }}
              />
            )}
          />
        )}
        <FormField control={control} name="date" rules={{ validate: (value) => Boolean(value) || 'Select a date' }} render={(field) => <DatePicker {...field} label="Date" required max={today} />} />
        <FormField
          control={control} name="reason" rules={{ validate: (value) => Boolean(value) || 'Select a reason' }}
          render={(field) => <Dropdown {...field} label="Reason" required placeholder="Select a reason" options={REASONS.map(({ value, label }) => ({ value, label }))} />}
        />
        <FormField control={control} name="reference" render={(field) => <Input {...field} label="Reference Number" placeholder="e.g. Supplier bill number" maxLength={50} />} />
        <FormField
          control={control} name="note" rules={{ validate: (value) => reason !== 'other' || Boolean(value.trim()) || 'Write down the reason' }}
          render={(field) => <Textarea {...field} className={`${fullRow} @4xl:col-span-3`} rows={2} label="Description" placeholder="What happened to the stock" required={reason === 'other'} maxLength={500} />}
        />
          </FormGrid>
        </FormSection>
        <AdjustmentLines control={control} setValue={setValue} currency={currency} />
      </div>
      <FormFooter>
        <Button type="submit" isLoading={change.isPending}>Save</Button>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
      </FormFooter>
    </Form>
  );
}
