import { useForm, useWatch } from 'react-hook-form';
import { Form, FormField, FormFooter } from '@/components/form';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { DatePicker, Dropdown, Input, Switch } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { SetupLink } from '@/features/organization/components/SetupLink';
import { gstinRule } from '@/features/organization/utils/rules';
import { todayIso } from '@/utils/date';
import { TaxHeader } from '../components/TaxesLayout';
import { useGstSettings, useSaveGstSettings } from '../hooks/useTaxes';
import type { GstSettings } from '../services/taxes.service';

const TYPES = [
  { value: 'regular', label: 'Regular', description: 'Charges GST on bills and claims it back on purchases.' },
  { value: 'composition', label: 'Composition scheme', description: 'Pays a fixed share of its sales and may not charge GST on bills.' },
];
const QUESTION = 'Is your business registered for GST?';
const row = { layout: 'horizontal', className: 'max-w-3xl md:grid-cols-[16rem_1fr]' } as const;

/** Also step 2 of the shop setup. */
export function GstSettingsPage() {
  const settings = useGstSettings();
  return (
    <>
      <title>{`GST Settings · ${appConfig.name}`}</title>
      <TaxHeader><h1 className="text-lg font-medium">GST Settings</h1></TaxHeader>
      <AsyncView data={settings.data} isLoading={settings.isLoading} error={settings.error} onRetry={() => void settings.refetch()}>
        {(data) => <GstForm settings={data} />}
      </AsyncView>
    </>
  );
}

function GstForm({ settings }: { settings: GstSettings }) {
  const save = useSaveGstSettings();
  const form = useForm<Omit<GstSettings, 'registrationType'> & { registrationType: string | null }>({ defaultValues: settings });
  const { control } = form;
  const registered = useWatch({ control, name: 'registered' });
  return (
    <Form
      form={form}
      className="flex-1 gap-0"
      onSubmit={async (values) => {
        form.reset(await save.mutateAsync({ ...values, gstin: values.gstin.trim().toUpperCase(), registrationType: values.registrationType ?? '' }));
        toast.success('GST settings saved.');
      }}
    >
      <div className="flex flex-col gap-6 px-4 py-6 md:px-6">
        <div className="flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 rounded-md bg-page p-5 text-sm">
          <span aria-hidden className="w-full md:w-90">{QUESTION}</span>
          <span aria-hidden className="w-6 font-medium">{registered ? 'Yes' : 'No'}</span>
          <FormField control={control} name="registered" render={(field) => <Switch {...field} label={QUESTION} hideLabel />} />
        </div>
        {registered ? (
          <div className="flex flex-col gap-5">
            <FormField
              control={control} name="registrationType" rules={{ required: 'Select a registration type' }}
              render={(field) => <Dropdown {...field} {...row} label="Registration Type" options={TYPES} required />}
            />
            <FormField
              control={control} name="gstin" rules={{ required: 'Enter your GSTIN', validate: gstinRule }}
              render={(field) => <Input {...field} {...row} label="GSTIN" placeholder="Enter a valid 15 digit GSTIN number" maxLength={15} required />}
            />
            <FormField control={control} name="legalName" render={(field) => <Input {...field} {...row} label="Business Legal Name" placeholder="As on the GST certificate" maxLength={150} />} />
            <FormField control={control} name="tradeName" render={(field) => <Input {...field} {...row} label="Business Trade Name" maxLength={150} />} />
            <FormField control={control} name="registeredOn" render={(field) => <DatePicker {...field} {...row} label="GST Registered On" max={todayIso()} clearable />} />
          </div>
        ) : (
          settings.registered && <p role="status" className="max-w-3xl text-sm text-muted">After saving, the GSTIN is removed and the default tax is switched off. Shops without GST registration may not charge GST.</p>
        )}
      </div>
      <FormFooter>
        <Button type="submit" isLoading={save.isPending}>Save</Button>
        <SetupLink />
      </FormFooter>
    </Form>
  );
}
