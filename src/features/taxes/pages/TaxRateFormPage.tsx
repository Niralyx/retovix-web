import { ChevronLeft } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Form, FormField, FormFooter } from '@/components/form';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Input, PercentInput } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { TaxHeader } from '../components/TaxesLayout';
import { useChangeTaxRates, useTaxRates } from '../hooks/useTaxes';
import { taxesService, type TaxRate } from '../services/taxes.service';

const row = { layout: 'horizontal', className: 'max-w-2xl' } as const;

/** A new tax, or an existing one when its id is in the address. */
export function TaxRateFormPage() {
  const { taxRateId } = useParams();
  const taxes = useTaxRates();
  const title = taxRateId ? 'Edit Tax' : 'New Tax';
  return (
    <>
      <title>{`${title} · ${appConfig.name}`}</title>
      <TaxHeader>
        <Link to={ROUTES.taxRates} aria-label="Back to tax rates" className="-ms-2 grid size-8 place-items-center rounded-md hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus">
          <ChevronLeft aria-hidden className="size-5" />
        </Link>
        <h1 className="text-lg font-medium">{title}</h1>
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
      <div className="flex flex-col gap-5 px-4 py-6 md:px-6">
        <FormField
          control={form.control} name="name" rules={{ validate: (value) => Boolean(value.trim()) || 'Enter the tax name' }}
          render={(field) => <Input {...field} {...row} label="Tax Name" placeholder="e.g. GST 12%" maxLength={50} required />}
        />
        <FormField
          control={form.control} name="ratePercent" rules={{ validate: (value) => value !== null || 'Enter the rate' }}
          render={(field) => <PercentInput {...field} {...row} label="Rate (%)" required />}
        />
        {rate?.isDefault && <p className="text-sm text-muted">This is the default tax. New items will use the changed rate.</p>}
      </div>
      <FormFooter>
        <Button type="submit" isLoading={change.isPending}>Save</Button>
        <Button variant="outline" onClick={() => void navigate(ROUTES.taxRates)}>Cancel</Button>
      </FormFooter>
    </Form>
  );
}
