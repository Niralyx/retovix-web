import { Settings } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch, type Control } from 'react-hook-form';
import { Form, FormBody, FormField, FormFooter, FormGrid, FormSection, fullRow, MoreFields } from '@/components/form';
import { PageBar } from '@/components/layout/page';
import { AsyncView } from '@/components/shared/states';
import { Button, IconButton } from '@/components/ui/button';
import { CountrySelect, CurrencySelect, Dropdown, EmailInput, Input, PhoneInput, phoneRule, TimezoneSelect } from '@/components/ui/fields';
import { FormSkeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { useGstSettings } from '@/features/taxes/hooks/useTaxes';
import { session } from '@/services/session';
import { todayIso } from '@/utils/date';
import { BillHeadPreview } from '../components/BillHeadPreview';
import { LogoUpload } from '../components/LogoUpload';
import { RegionalDialog } from '../components/RegionalDialog';
import { SetupLink } from '../components/SetupLink';
import { BUSINESS_TYPES_BY_VERTICAL, FISCAL_YEARS, INDIAN_STATES } from '../data/options';
import { useCurrentOrganization } from '../hooks/useCurrentOrganization';
import { useBusinessProfile, useSaveBusinessProfile } from '../hooks/useBusinessProfile';
import type { BusinessProfile, BusinessProfileInput } from '../types/organization.types';
import { dateFormatOptions } from '../utils/date-format';

type Values = Omit<BusinessProfileInput, 'businessType' | 'state' | 'fiscalYearStartMonth' | 'language' | 'dateFormat'>
  & Record<'businessType' | 'state' | 'fiscalYearStartMonth' | 'language' | 'dateFormat', string | null>;

const valuesOf = ({ businessName, businessType, phone, website, street, line2, city, state, postalCode, fiscalYearStartMonth, language, dateFormat }: BusinessProfile): Values => ({
  businessName, businessType, phone, website, street, line2, city, state, postalCode, fiscalYearStartMonth: String(fiscalYearStartMonth), language, dateFormat,
});

const LANGUAGES = [{ value: 'en', label: 'English' }];
const required = (message: string) => ({ required: message, validate: (value: string | null) => Boolean(value?.trim()) || message });

/** Name, contact, address and formats of the open business. Also step 1 of the shop setup. */
export function BusinessProfilePage() {
  // Every page in the shop has an open business.
  const id = session.getBusiness()?.id ?? '';
  const profile = useBusinessProfile(id);
  const organization = useCurrentOrganization();
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Business Profile · ${appConfig.name}`}</title>
      <PageBar title="Business Profile" note={organization && `ID: ${organization.orgId}`} />
      <AsyncView
        data={profile.data}
        isLoading={profile.isLoading}
        error={profile.error}
        onRetry={() => void profile.refetch()}
        loader={<div className="p-6"><FormSkeleton fields={8} /></div>}
      >
        {(data) => <ProfileForm profile={data} />}
      </AsyncView>
    </div>
  );
}

/** On its own, so that typing does not draw the whole form again. */
function BillHead({ control }: { control: Control<Values> }) {
  const gst = useGstSettings();
  const { businessName = '', phone = '', street = '', line2 = '', city = '', state, postalCode = '' } = useWatch({ control });
  return <BillHeadPreview shop={{ businessName, phone, street, line2, city, state: state ?? '', postalCode }} gst={gst.data} />;
}

function ProfileForm({ profile }: { profile: BusinessProfile }) {
  const [regional, setRegional] = useState(false);
  const save = useSaveBusinessProfile(profile.tenantId);
  const form = useForm<Values>({ defaultValues: valuesOf(profile) });
  const { control } = form;

  const submit = async (values: Values) => {
    const website = values.website.trim();
    const saved = await save.mutateAsync({
      ...values,
      businessType: values.businessType ?? '', state: values.state ?? '', language: values.language ?? 'en', dateFormat: values.dateFormat ?? '',
      website: website && !/^https?:\/\//i.test(website) ? `https://${website}` : website,
      fiscalYearStartMonth: Number(values.fiscalYearStartMonth),
    });
    form.reset(valuesOf(saved));
    toast.success('Business profile saved.');
  };

  return (
    <>
      <Form form={form} onSubmit={submit} className="flex-1 gap-0">
        <FormBody preview={<BillHead control={control} />}>
          <FormSection title="Your shop">
            <FormGrid>
              <FormField control={control} name="businessName" rules={required('Enter your business name')} render={(field) => <Input {...field} label="Business Name" placeholder="e.g. Siva Mart" maxLength={100} required />} />
              <FormField
                control={control} name="businessType" rules={required('Select your business type')}
                render={(field) => <Dropdown {...field} label="Business Type" options={[...BUSINESS_TYPES_BY_VERTICAL[profile.vertical]]} required />}
              />
              <FormField
                control={control} name="phone" rules={{ required: 'Enter your phone number', validate: phoneRule('Enter a valid phone number') }}
                render={(field) => <PhoneInput {...field} label="Phone" defaultCountry={profile.country} required />}
              />
              <EmailInput label="Email" value={profile.email} disabled />
              <FormField control={control} name="website" render={(field) => <Input {...field} label="Website" placeholder="e.g. sivamart.in" maxLength={200} inputMode="url" />} />
              <div className="row-span-2"><LogoUpload organizationId={profile.tenantId} logo={profile.logo} /></div>
            </FormGrid>
          </FormSection>

          <FormSection title="Address" description="Printed on every bill.">
            <FormGrid>
              <FormField control={control} name="street" render={(field) => <Input {...field} className={fullRow} label="Address Line 1" placeholder="Door No/Building Name/Floor" maxLength={200} />} />
              <FormField control={control} name="line2" render={(field) => <Input {...field} className={fullRow} label="Address Line 2" placeholder="Street/Area/Landmark" maxLength={200} />} />
              <FormField control={control} name="city" render={(field) => <Input {...field} label="City" placeholder="Enter name of the town/city" maxLength={80} />} />
              <FormField
                control={control} name="postalCode"
                rules={{ validate: (value) => !value.trim() || profile.country !== 'IN' || /^[1-9]\d{5}$/.test(value.trim()) || 'Enter a 6 digit PIN code' }}
                render={(field) => <Input {...field} label="ZIP/Postal Code" placeholder="Enter zip code" maxLength={20} />}
              />
              <FormField
                control={control} name="state" rules={required('Select a State/Union Territory')}
                render={(field) => profile.country === 'IN'
                  ? <Dropdown {...field} label="State" options={INDIAN_STATES} searchable required />
                  : <Input {...field} value={field.value ?? ''} label="State" placeholder="Enter the state" maxLength={80} required />}
              />
              <CountrySelect label="Business Location" value={profile.country} required disabled />
            </FormGrid>
          </FormSection>

          <MoreFields title="Money, dates and language" description="Currency, time zone, fiscal year and how dates are written" names={['fiscalYearStartMonth', 'language', 'dateFormat']}>
            <FormGrid>
              <div className="flex items-end gap-2">
                <CurrencySelect className="flex-1" label="Base Currency" value={profile.currency} disabled />
                <IconButton icon={Settings} label="Change currency and time zone" className="text-primary" onClick={() => setRegional(true)} />
              </div>
              <TimezoneSelect label="Time Zone" value={profile.timezone} disabled />
              <FormField control={control} name="fiscalYearStartMonth" rules={required('Select a fiscal year')} render={(field) => <Dropdown {...field} label="Fiscal Year" options={FISCAL_YEARS} />} />
              <FormField control={control} name="dateFormat" rules={required('Select a date format')} render={(field) => <Dropdown {...field} label="Date Format" options={dateFormatOptions(todayIso())} />} />
              <FormField control={control} name="language" rules={required('Select a language')} render={(field) => <Dropdown {...field} label="Language" options={LANGUAGES} />} />
            </FormGrid>
          </MoreFields>
        </FormBody>
        <FormFooter>
          <Button type="submit" isLoading={save.isPending}>Save</Button>
          <SetupLink />
        </FormFooter>
      </Form>
      {/* Outside the form: its own form would submit this one too. */}
      {regional && <RegionalDialog profile={profile} onClose={() => setRegional(false)} />}
    </>
  );
}
