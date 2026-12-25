import { useForm, useWatch, type Control } from 'react-hook-form';
import { Form, FormBody, FormField, FormFooter, FormGrid, FormSection, fullRow } from '@/components/form';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { DatePicker, Dropdown, Input, Switch } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { BillHeadPreview } from '@/features/organization/components/BillHeadPreview';
import { SetupLink } from '@/features/organization/components/SetupLink';
import { useBusinessProfile } from '@/features/organization/hooks/useBusinessProfile';
import { gstinRule } from '@/features/organization/utils/rules';
import { session } from '@/services/session';
import { todayIso } from '@/utils/date';
import { TaxHeader } from '../components/TaxesLayout';
import { useGstSettings, useSaveGstSettings } from '../hooks/useTaxes';
import type { GstSettings } from '../services/taxes.service';

const TYPES = [
  { value: 'regular', label: 'Regular', description: 'Charges GST on bills and claims it back on purchases.' },
  { value: 'composition', label: 'Composition scheme', description: 'Pays a fixed share of its sales and may not charge GST on bills.' },
];
const QUESTION = 'Is your business registered for GST?';

/** Also step 2 of the shop setup. */
export function GstSettingsPage() {
  const settings = useGstSettings();
  return (
    <>
      <title>{`GST Settings · ${appConfig.name}`}</title>
      <TaxHeader><h1 className="sr-only">GST Settings</h1></TaxHeader>
      <AsyncView data={settings.data} isLoading={settings.isLoading} error={settings.error} onRetry={() => void settings.refetch()}>
        {(data) => <GstForm settings={data} />}
      </AsyncView>
    </>
  );
}

type Values = Omit<GstSettings, 'registrationType'> & { registrationType: string | null };

/** On its own, so that typing does not draw the whole form again. */
function BillHead({ control }: { control: Control<Values> }) {
  const { registered = false, registrationType = null, gstin = '', legalName = '', tradeName = '' } = useWatch({ control });
  const shop = useBusinessProfile(session.getBusiness()?.id ?? '');
  return <BillHeadPreview shop={shop.data} gst={{ registered, registrationType, gstin, legalName, tradeName }} />;
}

function GstForm({ settings }: { settings: GstSettings }) {
  const save = useSaveGstSettings();
  const form = useForm<Values>({ defaultValues: settings });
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
      <FormBody preview={<BillHead control={control} />}>
        <FormSection
          toggle={(
            <div className="flex items-center justify-between gap-4 rounded-md bg-page p-4">
              <span aria-hidden className="font-medium">{QUESTION}</span>
              <div className="flex shrink-0 items-center gap-3 text-sm">
                <span aria-hidden className="font-medium">{registered ? 'Yes' : 'No'}</span>
                <FormField control={control} name="registered" render={(field) => <Switch {...field} label={QUESTION} hideLabel />} />
              </div>
            </div>
          )}
        >
          {registered ? (
            <FormGrid>
              <FormField
                control={control} name="registrationType" rules={{ required: 'Select a registration type' }}
                render={(field) => <Dropdown {...field} label="Registration Type" options={TYPES} required />}
              />
              <FormField
                control={control} name="gstin" rules={{ required: 'Enter your GSTIN', validate: gstinRule }}
                render={(field) => <Input {...field} label="GSTIN" placeholder="Enter a valid 15 digit GSTIN number" maxLength={15} required />}
              />
              <FormField control={control} name="legalName" render={(field) => <Input {...field} className={fullRow} label="Business Legal Name" placeholder="As on the GST certificate" maxLength={150} />} />
              <FormField control={control} name="tradeName" render={(field) => <Input {...field} label="Business Trade Name" placeholder="Name on your shop board" maxLength={150} />} />
              <FormField control={control} name="registeredOn" render={(field) => <DatePicker {...field} label="GST Registered On" max={todayIso()} clearable />} />
            </FormGrid>
          ) : (
            <p role="status" className="text-sm text-muted">{settings.registered ? 'After saving, the GSTIN is removed and the default tax is switched off. Shops without GST registration may not charge GST.' : 'Then your bills show no tax. You can switch it on when you have a GSTIN.'}</p>
          )}
        </FormSection>
      </FormBody>
      <FormFooter>
        <Button type="submit" isLoading={save.isPending}>Save</Button>
        <SetupLink />
      </FormFooter>
    </Form>
  );
}
