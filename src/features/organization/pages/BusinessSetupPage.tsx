import { useQueryClient } from '@tanstack/react-query';
import { Check, LogOut, Plus, Store, UtensilsCrossed } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Form, FormField } from '@/components/form';
import { AppLogo } from '@/components/layout/logo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CountrySelect, CurrencySelect, DatePicker, Dropdown, Input, PhoneInput, phoneRule, TimezoneSelect } from '@/components/ui/fields';
import { appConfig } from '@/config/app.config';
import { env } from '@/config/env';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/features/auth';
import { BUSINESS_TYPES_BY_VERTICAL, INDIAN_STATES } from '../data/options';
import { cn } from '@/lib/cn';
import { todayIso } from '@/utils/date';
import { ProvisioningProgress } from '../components/ProvisioningProgress';
import { useOpenOrganization } from '../hooks/useOpenOrganization';
import { organizationKeys, organizationService } from '../services/organization.service';
import type { Provisioning } from '../types/organization.types';
import { initialsOf } from '../utils/format';
import { selectedPlan } from '../utils/selected-plan';

const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i;

const monthName = (month: number) => new Date(2000, month, 1).toLocaleString('en', { month: 'long' });
/** The value is the first month, 1 to 12. */
const FISCAL_YEARS = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `${monthName(i)} - ${monthName(i + 11)}` }));

const SIDEBAR_CAPABILITIES = [
  'Inventory Management',
  'Sales & Customer Management',
  'Purchase & Vendor Management',
  'Item Serial & Batch tracking',
  'Delivery Management',
  'Multi Location management',
  'Session & Cash tracking',
  'Reports & Dashboards',
  'Counter billing apps for Windows, iOS & Android',
  'Unlimited POS transactions',
  'Offline Billing',
  'Online Store',
];

interface BusinessProfileValues {
  vertical: 'retail' | 'restaurant';
  businessName: string;
  phone: string;
  businessType: string | null;
  country: string | null;
  state: string | null;
  gstin: string;
  street: string;
  city: string;
  postalCode: string;
  fiscalYearStartMonth: string | null;
  timezone: string | null;
  currency: string | null;
  inventoryStartDate: string;
}

export function BusinessSetupPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const client = useQueryClient();
  const open = useOpenOrganization();
  const { user, signOut } = useAuth();
  const signup = user?.signup;
  const { plan, billing } = selectedPlan(params, signup);
  const [showAddress, setShowAddress] = useState(false);
  const [started, setStarted] = useState<Provisioning | null>(null);
  // The same key for every try, so a lost answer cannot create the business twice.
  const [requestKey] = useState(() => crypto.randomUUID());

  const form = useForm<BusinessProfileValues>({
    defaultValues: {
      vertical: signup?.industry === 'restaurant' ? 'restaurant' : 'retail',
      businessName: '',
      phone: user?.phone ?? '+91',
      businessType: signup?.industry || null,
      country: appConfig.country,
      state: signup?.state ?? 'Tamil Nadu',
      gstin: '',
      street: '',
      city: '',
      postalCode: '',
      fiscalYearStartMonth: '4',
      timezone: 'Asia/Kolkata',
      currency: appConfig.currency,
      inventoryStartDate: todayIso(),
    },
  });

  const vertical = useWatch({ control: form.control, name: 'vertical' });

  const businessTypeOptions = [...BUSINESS_TYPES_BY_VERTICAL[vertical]];

  const submit = async ({ businessType, country, state, gstin, fiscalYearStartMonth, timezone, currency, ...values }: BusinessProfileValues) => {
    setStarted(await organizationService.create({
      ...values, plan, billing,
      businessName: values.businessName.trim(),
      businessType: businessType ?? '',
      country: country ?? appConfig.country,
      state: state ?? '',
      ...(gstin.trim() && { gstin: gstin.trim() }),
      fiscalYearStartMonth: Number(fiscalYearStartMonth ?? 4),
      timezone: timezone ?? '',
      currency: currency ?? '',
    }, requestKey));
  };

  const openNew = useCallback(async (ready: Provisioning) => {
    await client.invalidateQueries({ queryKey: organizationKeys.list, exact: true });
    try {
      await open(ready);
    } catch {
      await navigate(ROUTES.organizations, { replace: true });
    }
  }, [client, navigate, open]);

  return (
    <div className="flex min-h-dvh flex-col bg-surface lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col justify-between bg-foreground px-6 py-7 text-surface lg:w-[290px]">
        <div>
          <a href={env.siteUrl} className="inline-block">
            <AppLogo inverted />
          </a>

          <p className="mt-7 text-xs font-semibold tracking-wide text-surface/90">
            What can Retovix POS help you with?
          </p>

          <ul className="mt-4 space-y-2.5 text-xs text-surface/80">
            {SIDEBAR_CAPABILITIES.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span aria-hidden className="mt-1 size-1.5 shrink-0 rotate-45 bg-primary" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex items-center gap-3 border-t border-surface/15 pt-5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">
            {initialsOf(user?.name ?? '')}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-surface">{user?.name}</p>
            <p className="truncate text-[11px] text-surface/70">{user?.email}</p>
            <Button
              type="button"
              variant="link"
              size="sm"
              leftIcon={LogOut}
              onClick={() => void signOut().catch(() => undefined)}
              className="mt-0.5 h-auto p-0 text-[11px] font-medium text-primary hover:text-surface"
            >
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      <main className="flex-1 bg-surface px-4 py-8 sm:px-10 lg:px-14">
        <div className="max-w-3xl">
          <div>
            <h1 className="text-xl font-bold text-foreground sm:text-2xl">Set up your Business profile</h1>
            <div className="mt-2 h-0.5 w-10 bg-primary" />
          </div>

          {started ? (
            <ProvisioningProgress started={started} onReady={openNew} />
          ) : (
            <Form form={form} onSubmit={submit} className="mt-7 gap-5">
              <div>
                <p className="mb-2.5 text-sm font-medium text-foreground">
                  Business Vertical <span className="text-danger">*</span>
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { id: 'retail' as const, label: 'Retail', icon: Store },
                    { id: 'restaurant' as const, label: 'Restaurant', icon: UtensilsCrossed },
                  ].map((item) => {
                    const selected = vertical === item.id;
                    return (
                      <Button
                        key={item.id}
                        type="button"
                        variant="outline"
                        onClick={() => {
                          form.setValue('vertical', item.id);
                          form.setValue('businessType', null);
                        }}
                        className={cn(
                          'relative h-auto justify-between gap-3 px-4 py-4 text-left',
                          selected
                            ? 'border-primary bg-primary-subtle/50 font-semibold text-foreground hover:bg-primary-subtle/60'
                            : 'border-control-line bg-surface font-normal text-foreground hover:bg-subtle',
                        )}
                      >
                        <span className="flex items-center gap-3">
                          <span
                            className={cn(
                              'inline-flex size-5 items-center justify-center rounded-full border',
                              selected ? 'border-primary bg-primary text-on-primary' : 'border-control-line bg-surface text-muted',
                            )}
                          >
                            <Check aria-hidden className="size-3" />
                          </span>
                          <span className="text-sm">{item.label}</span>
                        </span>
                        <item.icon aria-hidden className={cn('size-6', selected ? 'text-primary' : 'text-muted')} />
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="businessName"
                  rules={{ required: 'Enter your business name' }}
                  render={(field) => (
                    <Input {...field} label="Business Name" placeholder="e.g. Siva Store" required />
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  rules={{ required: 'Enter a valid phone number', validate: phoneRule('Enter a valid phone number') }}
                  render={(field) => (
                    <PhoneInput {...field} label="Phone Number" placeholder="Enter your phone number" defaultCountry="IN" clearable required />
                  )}
                />
                <FormField
                  control={form.control}
                  name="businessType"
                  rules={{ required: 'Select your business type' }}
                  render={(field) => (
                    <Dropdown
                      {...field}
                      label="Business Type"
                      options={businessTypeOptions}
                      placeholder="Select your business type"
                      required
                    />
                  )}
                />
                <FormField
                  control={form.control}
                  name="country"
                  rules={{ required: 'Select country' }}
                  render={(field) => <CountrySelect {...field} label="Country" required disabled />}
                />
                <FormField
                  control={form.control}
                  name="state"
                  rules={{ required: 'Select a State/Union Territory' }}
                  render={(field) => (
                    <Dropdown
                      {...field}
                      label="State/Union Territory"
                      options={INDIAN_STATES}
                      placeholder="Select a State/Territory"
                      searchable
                      required
                    />
                  )}
                />
                <FormField
                  control={form.control}
                  name="gstin"
                  rules={{ validate: (v) => !v.trim() || GSTIN.test(v.trim()) || 'Enter a valid 15 digit GSTIN number' }}
                  render={(field) => (
                    <Input
                      {...field}
                      label="GSTIN Number"
                      optionalText="(Optional)"
                      placeholder="Enter a valid 15 digit GSTIN number"
                      maxLength={15}
                    />
                  )}
                />
              </div>

              <div>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  leftIcon={Plus}
                  onClick={() => setShowAddress((v) => !v)}
                  className="px-0"
                >
                  {showAddress ? 'Hide Business Address' : 'Add Business Address'}
                </Button>
                {showAddress && (
                  <div className="mt-3 grid grid-cols-1 gap-3 rounded-md border border-line bg-page p-4 sm:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="street"
                      render={(f) => <Input {...f} label="Street address" placeholder="42 Anna Salai" />}
                    />
                    <FormField
                      control={form.control}
                      name="city"
                      render={(f) => <Input {...f} label="City" placeholder="Chennai" />}
                    />
                    <FormField
                      control={form.control}
                      name="postalCode"
                      render={(f) => <Input {...f} label="Postal code" placeholder="600002" />}
                    />
                  </div>
                )}
              </div>

              <section className="border-t border-line pt-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold underline underline-offset-4 text-foreground">More Info</h2>
                  <span className="flex items-center gap-2">
                    <Badge variant="neutral" size="sm">{plan.toUpperCase()} {plan === 'free' ? 'PLAN' : 'TRIAL'}</Badge>
                    <a href={`${env.siteUrl}/pricing`} className="text-xs font-medium text-primary hover:underline">Change plan</a>
                  </span>
                </div>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-3 sm:items-center">
                    <span className="text-muted">Language:</span>
                    <span className="font-medium text-foreground sm:col-span-2">English</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-center">
                    <span className="text-muted">Time Zone:</span>
                    <div className="sm:col-span-2">
                      <FormField
                        control={form.control}
                        name="timezone"
                        render={(f) => <TimezoneSelect {...f} label="Time Zone" hideLabel />}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-center">
                    <span className="text-muted">Base Currency:</span>
                    <div className="sm:col-span-2">
                      <FormField
                        control={form.control}
                        name="currency"
                        render={(f) => <CurrencySelect {...f} label="Base Currency" hideLabel />}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-center">
                    <span className="text-muted">Fiscal Year:</span>
                    <div className="sm:col-span-2">
                      <FormField
                        control={form.control}
                        name="fiscalYearStartMonth"
                        rules={{ required: 'Select a fiscal year' }}
                        render={(f) => <Dropdown {...f} label="Fiscal Year" hideLabel options={FISCAL_YEARS} required />}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-center">
                    <span className="text-muted">
                      Inventory Start Date<span className="text-danger">*</span>:
                    </span>
                    <div className="max-w-xs sm:col-span-2">
                      <FormField
                        control={form.control}
                        name="inventoryStartDate"
                        rules={{ required: 'Select an inventory start date' }}
                        render={(f) => <DatePicker {...f} label="Inventory Start Date" hideLabel required />}
                      />
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-xs text-muted">
                  You can update some of these preferences from Settings anytime.
                </p>
              </section>

              <div className="sticky bottom-0 -mx-4 border-t border-line bg-surface px-4 py-4 sm:-mx-10 sm:px-10 lg:-mx-14 lg:px-14">
                <Button type="submit" size="lg" isLoading={form.formState.isSubmitting}>
                  Get Started
                </Button>
              </div>
            </Form>
          )}
        </div>
      </main>
    </div>
  );
}
