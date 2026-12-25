import { useQueryClient } from '@tanstack/react-query';
import { Check, LogOut, Store, UtensilsCrossed } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Form, FormField, FormGrid, FormSection, fullRow, MoreFields } from '@/components/form';
import { ShopBackdrop } from '@/components/layout/backdrop';
import { AppLogo } from '@/components/layout/logo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CountrySelect, CurrencySelect, DatePicker, Dropdown, Input, PhoneInput, phoneRule, TimezoneSelect } from '@/components/ui/fields';
import { appConfig } from '@/config/app.config';
import { env } from '@/config/env';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/features/auth';
import { BUSINESS_TYPES_BY_VERTICAL, FISCAL_YEARS, INDIAN_STATES } from '../data/options';
import { cn } from '@/lib/cn';
import { todayIso } from '@/utils/date';
import { ProvisioningProgress } from '../components/ProvisioningProgress';
import { useOpenOrganization } from '../hooks/useOpenOrganization';
import { organizationKeys, organizationService } from '../services/organization.service';
import type { Provisioning } from '../types/organization.types';
import { initialsOf } from '../utils/format';
import { gstinRule } from '../utils/rules';
import { selectedPlan } from '../utils/selected-plan';

const SIDEBAR_CAPABILITIES = [
  'Billing with barcode, cash, card and UPI',
  'GST invoices and receipts',
  'Items with variants, import from Excel',
  'Stock on hand and adjustments',
  'Returns, refunds and credit notes',
  'POS registers with counted cash',
  'Customers and what they bought',
  'Staff with roles and access per store',
  'Sales, item and tax reports',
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
      <aside className="flex w-full shrink-0 flex-col relative isolate justify-between overflow-hidden bg-ink px-6 py-7 text-on-ink lg:sticky lg:top-0 lg:h-dvh lg:w-80">
        <ShopBackdrop className="opacity-25" />
        <div>
          <a href={env.siteUrl} className="inline-block">
            <AppLogo inverted />
          </a>

          <p className="mt-8 hidden text-lg font-semibold lg:block">
            What you get
          </p>

          <ul className="mt-4 hidden space-y-2.5 text-sm text-on-ink/90 lg:block">
            {SIDEBAR_CAPABILITIES.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 flex items-center gap-3 border-t border-on-ink/15 pt-5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">
            {initialsOf(user?.name ?? '')}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-on-ink">{user?.name}</p>
            <p className="truncate text-xs text-on-ink/85">{user?.email}</p>
            <Button
              type="button"
              variant="link"
              size="sm"
              leftIcon={LogOut}
              onClick={() => void signOut().catch(() => undefined)}
              className="mt-0.5 h-auto p-0 text-xs font-medium text-accent hover:text-on-ink"
            >
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      <main className="@container flex-1 bg-surface px-4 pt-8 sm:px-10 lg:px-14">
        <div className="max-w-3xl">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Set up your shop</h1>
          <p className="mt-1 text-muted">A few questions, then you can start billing.</p>

          {started ? (
            <ProvisioningProgress started={started} onReady={openNew} />
          ) : (
            <Form form={form} onSubmit={submit} className="mt-4 gap-0 divide-y divide-line">
              <FormSection>
                <div>
                <p className="mb-2 text-sm font-medium text-foreground">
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
                            ? 'border-primary bg-primary-subtle font-semibold text-foreground hover:bg-primary-subtle'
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
              <FormGrid>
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
                  rules={{ validate: gstinRule }}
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
              </FormGrid>
              </FormSection>

              <MoreFields title="Business address" description="Printed on your bills. You can add it later" names={['street', 'city', 'postalCode']}>
                <FormGrid>
                  <FormField control={form.control} name="street" render={(f) => <Input {...f} className={fullRow} label="Street address" placeholder="42 Anna Salai" />} />
                  <FormField control={form.control} name="city" render={(f) => <Input {...f} label="City" placeholder="Chennai" />} />
                  <FormField control={form.control} name="postalCode" render={(f) => <Input {...f} label="Postal code" placeholder="600002" />} />
                </FormGrid>
              </MoreFields>

              <MoreFields title="Money and dates" description="Indian rupee, April to March. Right for most shops in India" names={['timezone', 'currency', 'fiscalYearStartMonth', 'inventoryStartDate']}>
                <FormGrid>
                  <FormField control={form.control} name="currency" render={(f) => <CurrencySelect {...f} label="Base Currency" />} />
                  <FormField control={form.control} name="timezone" render={(f) => <TimezoneSelect {...f} label="Time Zone" />} />
                  <FormField control={form.control} name="fiscalYearStartMonth" rules={{ required: 'Select a fiscal year' }} render={(f) => <Dropdown {...f} label="Fiscal Year" options={FISCAL_YEARS} required />} />
                  <FormField control={form.control} name="inventoryStartDate" rules={{ required: 'Select an inventory start date' }} render={(f) => <DatePicker {...f} label="Inventory Start Date" required />} />
                </FormGrid>
                <p className="mt-4 text-sm text-muted">The language is English. You can change some of these later in the settings.</p>
              </MoreFields>

              <div className="sticky bottom-0 z-(--z-sticky) -mx-4 -mt-px border-t border-line bg-surface px-4 py-4 sm:-mx-10 sm:px-10 lg:-mx-14 lg:px-14">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Button type="submit" size="lg" isLoading={form.formState.isSubmitting}>Get Started</Button>
                  <span className="flex items-center gap-2 text-sm">
                    <Badge size="sm">{plan.charAt(0).toUpperCase() + plan.slice(1)} {plan === 'free' ? 'plan' : 'trial'}</Badge>
                    <a href={`${env.siteUrl}/pricing`} className="font-medium text-primary hover:underline">Change plan</a>
                  </span>
                </div>
              </div>
            </Form>
          )}
        </div>
      </main>
    </div>
  );
}
