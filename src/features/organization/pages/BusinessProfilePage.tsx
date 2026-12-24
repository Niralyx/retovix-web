import { Settings } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Form, FormField } from '@/components/form';
import { AsyncView } from '@/components/shared/states';
import { Button, IconButton } from '@/components/ui/button';
import { CountrySelect, CurrencySelect, Dropdown, EmailInput, Input, PhoneInput, phoneRule, TimezoneSelect } from '@/components/ui/fields';
import { FormSkeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { session } from '@/services/session';
import { todayIso } from '@/utils/date';
import { LogoUpload } from '../components/LogoUpload';
import { RegionalDialog } from '../components/RegionalDialog';
import { SetupLink } from '../components/SetupLink';
import { BUSINESS_TYPES_BY_VERTICAL, FISCAL_YEARS, INDIAN_STATES } from '../data/options';
import { useBusinessProfile, useSaveBusinessProfile } from '../hooks/useBusinessProfile';
import type { BusinessProfile, BusinessProfileInput } from '../types/organization.types';
import { dateFormatOptions } from '../utils/date-format';

type Values = Omit<BusinessProfileInput, 'businessType' | 'state' | 'fiscalYearStartMonth' | 'language' | 'dateFormat'>
  & Record<'businessType' | 'state' | 'fiscalYearStartMonth' | 'language' | 'dateFormat', string | null>;

const valuesOf = ({ businessName, businessType, phone, website, street, line2, city, state, postalCode, fiscalYearStartMonth, language, dateFormat }: BusinessProfile): Values => ({
  businessName, businessType, phone, website, street, line2, city, state, postalCode, fiscalYearStartMonth: String(fiscalYearStartMonth), language, dateFormat,
});

const LANGUAGES = [{ value: 'en', label: 'English' }];
/** The label beside the field, as wide in both columns. */
const row = { layout: 'horizontal', className: 'md:grid-cols-[11rem_1fr] xl:grid-cols-[14rem_1fr]' } as const;
const required = (message: string) => ({ required: message, validate: (value: string | null) => Boolean(value?.trim()) || message });

/** Name, contact, address and formats of the open business. Also step 1 of the shop setup. */
export function BusinessProfilePage() {
  // Every page in the shop has an open business.
  const id = session.getBusiness()?.id ?? '';
  const profile = useBusinessProfile(id);
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Business Profile · ${appConfig.name}`}</title>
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
        <Section>
          <Column>
            <FormField control={control} name="businessName" rules={required('Enter your business name')} render={(field) => <Input {...field} {...row} label="Business Name" maxLength={100} required />} />
            <FormField
              control={control} name="businessType" rules={required('Select your business type')}
              render={(field) => <Dropdown {...field} {...row} label="Business Type" options={[...BUSINESS_TYPES_BY_VERTICAL[profile.vertical]]} required />}
            />
            <CountrySelect {...row} label="Business Location" value={profile.country} required disabled />
            <FormField
              control={control} name="phone" rules={{ required: 'Enter your phone number', validate: phoneRule('Enter a valid phone number') }}
              render={(field) => <PhoneInput {...field} {...row} label="Phone" defaultCountry={profile.country} required />}
            />
            <EmailInput {...row} label="Email" value={profile.email} disabled />
            <FormField control={control} name="website" render={(field) => <Input {...field} {...row} label="Website" placeholder="e.g. sivamart.in" maxLength={200} inputMode="url" />} />
          </Column>
          <LogoUpload organizationId={profile.tenantId} logo={profile.logo} />
        </Section>

        <Section>
          <Column>
            <FormField control={control} name="street" render={(field) => <Input {...field} {...row} label="Address Line 1" placeholder="Door No/Building Name/Floor" maxLength={200} />} />
            <FormField control={control} name="line2" render={(field) => <Input {...field} {...row} label="Address Line 2" placeholder="Street/Area/Landmark" maxLength={200} />} />
            <FormField control={control} name="city" render={(field) => <Input {...field} {...row} label="City" placeholder="Enter name of the town/city" maxLength={80} />} />
          </Column>
          <Column>
            <FormField
              control={control} name="state" rules={required('Select a State/Union Territory')}
              render={(field) => profile.country === 'IN'
                ? <Dropdown {...field} {...row} label="State" options={INDIAN_STATES} searchable required />
                : <Input {...field} value={field.value ?? ''} {...row} label="State" maxLength={80} required />}
            />
            <FormField
              control={control} name="postalCode"
              rules={{ validate: (value) => !value.trim() || profile.country !== 'IN' || /^[1-9]\d{5}$/.test(value.trim()) || 'Enter a 6 digit PIN code' }}
              render={(field) => <Input {...field} {...row} label="ZIP/Postal Code" placeholder="Enter zip code" maxLength={20} />}
            />
          </Column>
        </Section>

        <Section>
          <Column>
            <FormField control={control} name="fiscalYearStartMonth" rules={required('Select a fiscal year')} render={(field) => <Dropdown {...field} {...row} label="Fiscal Year" options={FISCAL_YEARS} />} />
          </Column>
          <Column>
            <div className="flex items-start gap-2">
              <CurrencySelect layout="horizontal" className={`${row.className} flex-1`} label="Base Currency" value={profile.currency} disabled />
              <IconButton icon={Settings} label="Change currency and time zone" className="mt-auto text-primary md:mt-0" onClick={() => setRegional(true)} />
            </div>
          </Column>
        </Section>

        <Section last>
          <Column>
            <TimezoneSelect {...row} label="Time Zone" value={profile.timezone} disabled />
            <FormField control={control} name="language" rules={required('Select a language')} render={(field) => <Dropdown {...field} {...row} label="Language" options={LANGUAGES} />} />
          </Column>
          <Column>
            <FormField control={control} name="dateFormat" rules={required('Select a date format')} render={(field) => <Dropdown {...field} {...row} label="Date Format" options={dateFormatOptions(todayIso())} />} />
          </Column>
        </Section>

        <div className="sticky bottom-0 z-10 mt-auto flex items-center gap-4 border-t border-line bg-surface px-4 py-3 md:px-6">
          <Button type="submit" isLoading={save.isPending}>Save</Button>
          <SetupLink />
        </div>
      </Form>
      {/* Outside the form: its own form would submit this one too. */}
      {regional && <RegionalDialog profile={profile} onClose={() => setRegional(false)} />}
    </>
  );
}

const Section = ({ last = false, children }: { last?: boolean; children: ReactNode }) => (
  <div className={`grid items-start gap-x-24 gap-y-4 px-4 py-8 md:px-6 xl:grid-cols-2 ${last ? '' : 'border-b border-line'}`}>{children}</div>
);
const Column = ({ children }: { children: ReactNode }) => <div className="flex flex-col gap-4">{children}</div>;
