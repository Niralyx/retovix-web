import { ArrowLeft } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Form, FormBody, FormField, FormFooter, FormGrid, FormSection, Preview } from '@/components/form';
import { Slip, SlipPart, SlipRow } from '@/components/shared/receipt';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Input, PercentInput } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { useMoney } from '@/features/onboarding';
import { TaxHeader } from '../components/TaxesLayout';
import { useChangeTaxRates, useTaxRates } from '../hooks/useTaxes';
import { taxesService, type TaxRate } from '../services/taxes.service';

/** A new tax, or an existing one when its id is in the address. */
export function TaxRateFormPage() {
  const { taxRateId } = useParams();
  const taxes = useTaxRates();
  const title = taxRateId ? 'Edit Tax' : 'New Tax';
  return (
    <>
      <title>{`${title} · ${appConfig.name}`}</title>
      <TaxHeader>
        <Link to={ROUTES.taxRates} aria-label="Back to tax rates" className="grid size-8 place-items-center rounded-md hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus">
          <ArrowLeft aria-hidden className="size-4" />
        </Link>
        <h1 className="text-lg font-semibold">{title}</h1>
      </TaxHeader>
      {taxRateId ? (
        <AsyncView data={taxes.data} isLoading={taxes.isLoading} error={taxes.error} onRetry={() => void taxes.refetch()}>
          {({ rates }) => {
            const rate = rates.find(({ id }) => id === taxRateId);
            return rate ? <RateForm key={rate.id} rate={rate} /> : <EmptyState className="m-6" title="This tax does not exist" description="It may have been deleted." />;
          }}
        </AsyncView>
      ) : <RateForm />}
    </>
  );
}

function RateForm({ rate }: { rate?: TaxRate }) {
  const navigate = useNavigate();
  const change = useChangeTaxRates();
  const form = useForm<{ name: string; ratePercent: number | null }>({ defaultValues: { name: rate?.name ?? '', ratePercent: rate?.ratePercent ?? null } });
  const { name = '', ratePercent = null } = useWatch({ control: form.control });
  return (
    <Form
      form={form}
      className="flex-1 gap-0"
      onSubmit={async ({ name, ratePercent }) => {
        const input = { name: name.trim(), ratePercent: ratePercent ?? 0 };
        await change.mutateAsync(() => (rate ? taxesService.change(rate.id, input) : taxesService.add(input)));
        toast.success(rate ? 'Tax saved.' : 'Tax added.');
        await navigate(ROUTES.taxRates);
      }}
    >
      <FormBody preview={<TaxExample name={name.trim()} ratePercent={ratePercent ?? 0} />}>
        <FormSection {...(rate?.isDefault && { description: 'This is the default tax. New items will use the changed rate.', title: 'Default tax' })}>
          <FormGrid>
            <FormField
              control={form.control} name="name" rules={{ validate: (value) => Boolean(value.trim()) || 'Enter the tax name' }}
              render={(field) => <Input {...field} label="Tax Name" placeholder="e.g. GST 12%" maxLength={50} required />}
            />
            <FormField
              control={form.control} name="ratePercent" rules={{ validate: (value) => value !== null || 'Enter the rate' }}
              render={(field) => <PercentInput {...field} label="Rate (%)" placeholder="e.g. 12" required />}
            />
          </FormGrid>
        </FormSection>
      </FormBody>
      <FormFooter>
        <Button type="submit" isLoading={change.isPending}>Save</Button>
        <Button variant="outline" onClick={() => void navigate(ROUTES.taxRates)}>Cancel</Button>
      </FormFooter>
    </Form>
  );
}

/** The same rate on a price that includes the tax, and on one that does not. */
function TaxExample({ name, ratePercent }: { name: string; ratePercent: number }) {
  const { format } = useMoney();
  const label = `${name || 'Tax'}${name.includes('%') ? '' : ` ${ratePercent}%`}`;
  const inside = 100 - 100 / (1 + ratePercent / 100);
  return (
    <Preview title={`An item for ${format(100)}`}>
      <Slip>
        <p className="font-medium">When the price includes tax</p>
        <SlipRow name={`${label} inside`} value={format(inside)} />
        <SlipRow name="Customer pays" value={format(100)} strong />
        <SlipPart>
          <p className="font-medium">When tax is added to the price</p>
          <SlipRow name={label} value={format(ratePercent)} />
          <SlipRow name="Customer pays" value={format(100 + ratePercent)} strong />
        </SlipPart>
      </Slip>
    </Preview>
  );
}
