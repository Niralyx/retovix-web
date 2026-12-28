import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Form, FormBody, FormField, FormFooter, FormGrid, FormSection, fullRow, Preview } from '@/components/form';
import { PageBar } from '@/components/layout/page';
import { useConfirm } from '@/components/shared/confirm';
import { Slip, SlipPart, SlipRow } from '@/components/shared/receipt';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CheckboxGroup, Dropdown, Input, PhoneInput, phoneRule, TimePicker } from '@/components/ui/fields';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { INDIAN_STATES } from '@/features/organization/data/options';
import { formatDay, formatMinor } from '@/features/organization/utils/format';
import { PlanFull } from '@/features/organization/components/PlanFull';
import { gstinRule } from '@/features/organization/utils/rules';
import { getErrorMessage } from '@/services/api-error';
import { oneMoreText, storesFullText } from '../components/price-text';
import { useChangeStores, useStores } from '../hooks/useStores';
import { storesService, type Store, type StorePrice, type StoreRequest, type Stores } from '../services/stores.service';

const DAYS = [['mon', 'Monday'], ['tue', 'Tuesday'], ['wed', 'Wednesday'], ['thu', 'Thursday'], ['fri', 'Friday'], ['sat', 'Saturday'], ['sun', 'Sunday']].map(([value = '', label = '']) => ({ value, label }));

/** A new store, or an existing one when its id is in the address. */
export function StoreFormPage() {
  const { storeId } = useParams();
  const stores = useStores();
  const title = storeId ? 'Edit Store' : 'New Store';
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${title} · ${appConfig.name}`}</title>
      <PageBar title={title} backTo={{ to: ROUTES.stores, label: 'Back to stores' }} />
      <AsyncView data={stores.data} isLoading={stores.isLoading} error={stores.error && getErrorMessage(stores.error)} onRetry={() => void stores.refetch()}>
        {(data) => {
          const store = data.stores.find(({ id }) => id === storeId);
          return storeId && !store ? <EmptyState className="m-6" title="This store does not exist" /> : <StoreForm key={storeId} data={data} store={store} />;
        }}
      </AsyncView>
    </div>
  );
}

/** "S2", or the next code that is free. */
function nextCode(stores: Store[]) {
  let number = stores.length + 1;
  while (stores.some(({ code }) => code === `S${number}`)) number += 1;
  return `S${number}`;
}

type Values = Omit<StoreRequest, 'state' | 'openTime' | 'closeTime'> & Record<'state' | 'openTime' | 'closeTime', string | null>;
const valuesOf = ({ name, code, phone, street, line2, city, state, postalCode, taxNumber, openTime, closeTime, workingDays }: Store): Values => ({ name, code, phone, street, line2, city, state, postalCode, taxNumber, openTime, closeTime, workingDays });

function StoreForm({ data: { stores, country, taxNumber: businessGstin, price }, store }: { data: Stores; store: Store | undefined }) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const change = useChangeStores();
  const india = country === 'IN';
  /** Its place is the one of the business, and changes there. */
  const only = Boolean(store) && stores.length === 1;
  const ended = !store && price.status === 'trial_ended';
  const full = store ? null : storesFullText(price, stores.filter(({ active }) => active).length);
  const form = useForm<Values>({
    defaultValues: store ? valuesOf(store) : {
      name: '', code: nextCode(stores), phone: '', street: '', line2: '', city: '', state: stores[0]?.state ?? null, postalCode: '', taxNumber: '', openTime: '09:00', closeTime: '21:00', workingDays: DAYS.map(({ value }) => value),
    },
  });
  const { control } = form;

  const submit = async (values: Values) => {
    const request: StoreRequest = {
      ...values, name: values.name.trim(), code: values.code.trim().toUpperCase(), taxNumber: values.taxNumber.trim().toUpperCase(), postalCode: values.postalCode.trim(),
      state: values.state ?? '', openTime: values.openTime ?? '', closeTime: values.closeTime ?? '',
    };
    const costs = !store && oneMoreText(price);
    if (costs && !(await confirm({ title: `Add ${request.name}?`, message: costs, confirmLabel: 'Add Store' }))) return;
    await change.mutateAsync(() => (store ? storesService.update(store.id, request) : storesService.add(request, price.oneMoreMinor)));
    await navigate(ROUTES.stores);
    if (store) toast.success(`${request.name} is saved.`);
    else toast.success(`${request.name} is added.`, { description: 'Add a register there to start billing.', duration: 12_000, action: { label: 'New register', onClick: () => void navigate(`${ROUTES.registers}?new=1`) } });
  };

  return (
    <Form form={form} onSubmit={submit} className="flex-1 gap-0">
      <FormBody {...(!store && !full && price.oneMoreMinor > 0 && { preview: <PlanPrice price={price} open={stores.filter(({ active }) => active).length} /> })}>
        {ended && <Alert variant="warning" className="mt-5">Your free trial has ended, so no store can be added. Contact us to continue with a paid plan.</Alert>}
        {full && !ended && <div className="pt-5"><PlanFull text={full} /></div>}
        <FormSection title="Store">
          <FormGrid>
            <FormField control={control} name="name" rules={{ validate: (value) => Boolean(value.trim()) || 'Enter the store name' }} render={(field) => <Input {...field} label="Store Name" placeholder="e.g. Anna Nagar" maxLength={100} required />} />
            <FormField
              control={control} name="code" rules={{ validate: (value) => /^[a-z0-9]{2,6}$/i.test(value.trim()) || 'Use 2 to 6 letters or numbers' }}
              render={(field) => <Input {...field} label="Store Code" placeholder="e.g. ANNA" info="Your own short code. Every store needs a different one." maxLength={6} required />}
            />
          </FormGrid>
        </FormSection>

        {only ? (
          <Alert variant="info">Your only store has the address, phone and GSTIN of your business. Change them in <Link to={ROUTES.businessProfile} className="underline">Business Profile</Link>.</Alert>
        ) : (
          <FormSection title="Address and contact" description="Printed on the bills of this store.">
            <FormGrid>
              <FormField control={control} name="street" render={(field) => <Input {...field} className={fullRow} label="Address Line 1" placeholder="Door No/Building Name/Floor" maxLength={200} />} />
              <FormField control={control} name="line2" render={(field) => <Input {...field} className={fullRow} label="Address Line 2" placeholder="Street/Area/Landmark" maxLength={200} />} />
              <FormField control={control} name="city" render={(field) => <Input {...field} label="City" placeholder="Enter name of the town/city" maxLength={80} />} />
              <FormField
                control={control} name="postalCode" rules={{ validate: (value) => !value.trim() || !india || /^[1-9]\d{5}$/.test(value.trim()) || 'Enter a 6 digit PIN code' }}
                render={(field) => <Input {...field} label="ZIP/Postal Code" placeholder="Enter zip code" maxLength={20} />}
              />
              <FormField
                control={control} name="state" rules={{ validate: (value) => Boolean(value?.trim()) || 'Select a State/Union Territory' }}
                render={(field) => india
                  ? <Dropdown {...field} label="State" placeholder="Select a state" options={INDIAN_STATES} searchable required />
                  : <Input {...field} value={field.value ?? ''} label="State" placeholder="Enter the state" maxLength={80} required />}
              />
              <FormField control={control} name="phone" rules={{ validate: phoneRule('Enter a valid phone number') }} render={(field) => <PhoneInput {...field} label="Phone" defaultCountry={country} helperText="Empty: bills show the phone of the business." />} />
              {businessGstin && (
                <FormField
                  control={control} name="taxNumber" {...(india && { rules: { validate: gstinRule } })}
                  render={(field) => <Input {...field} className={fullRow} label="GSTIN of this store" placeholder={`e.g. ${businessGstin}`} maxLength={15} helperText={`Only if it has its own, as in another state. Empty: ${businessGstin} is used.`} />}
                />
              )}
            </FormGrid>
          </FormSection>
        )}

        <FormSection title="Opening hours">
          <FormGrid>
            <FormField control={control} name="openTime" rules={{ required: 'Choose the opening time' }} render={(field) => <TimePicker {...field} label="Opens" placeholder="Choose a time" required />} />
            <FormField control={control} name="closeTime" rules={{ required: 'Choose the closing time' }} render={(field) => <TimePicker {...field} label="Closes" placeholder="Choose a time" required />} />
            <FormField control={control} name="workingDays" rules={{ validate: (days) => days.length > 0 || 'Select at least one open day' }} render={(field) => <CheckboxGroup {...field} className={fullRow} label="Open Days" options={DAYS} columns={3} required />} />
          </FormGrid>
        </FormSection>
      </FormBody>
      <FormFooter>
        <Button type="submit" isLoading={change.isPending} disabled={ended || Boolean(full)}>{store ? 'Save' : 'Add Store'}</Button>
        <Button variant="outline" onClick={() => void navigate(ROUTES.stores)}>Cancel</Button>
      </FormFooter>
    </Form>
  );
}

/** What the plan costs before and after. */
function PlanPrice({ price: { planName, currency, billing, nowMinor, oneMoreMinor, status, trialEndsAt }, open }: { price: StorePrice; open: number }) {
  return (
    <Preview title="What it costs">
      <Slip>
        <p className="text-center text-base font-semibold">{planName} plan</p>
        <SlipPart>
          <SlipRow name={`Now, ${open} ${open === 1 ? 'store' : 'stores'}`} value={formatMinor(nowMinor, currency)} />
          <SlipRow name="This store" value={`+ ${formatMinor(oneMoreMinor - nowMinor, currency)}`} />
        </SlipPart>
        <SlipPart><SlipRow strong name={billing === 'yearly' ? 'Each year' : 'Each month'} value={formatMinor(oneMoreMinor, currency)} /></SlipPart>
        <p className="mt-2 text-xs text-muted">Tax is added.{status === 'trialing' && trialEndsAt && ` Free until ${formatDay(trialEndsAt)}, the end of your trial.`}</p>
      </Slip>
    </Preview>
  );
}
