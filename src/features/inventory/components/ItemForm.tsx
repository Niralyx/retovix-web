import { CirclePlus, Settings, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { Form, FormField, FormFooter, RepeatableFields } from '@/components/form';
import { useConfirm } from '@/components/shared/confirm';
import { Button, IconButton } from '@/components/ui/button';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { Checkbox, CurrencyInput, Dropdown, Input, MeasureInput, NumberInput, RadioGroup, TagsInput, Textarea, type Option } from '@/components/ui/fields';
import type { TaxRates } from '@/features/taxes/services/taxes.service';
import {
  IDENTIFIERS, INVENTORY_ACCOUNTS, LENGTH_UNITS, NO_TAX, PURCHASE_ACCOUNTS, SALES_ACCOUNTS, UNITS, VALUATIONS, WEIGHT_UNITS,
} from '../data/options';
import type { ItemList, ItemOptions } from '../services/items.service';
import type { IdentifierType, ItemFormValues } from '../types/item.types';
import { MAX_VARIANTS, repeatedSku, variantNames } from '../utils/variants';
import { ItemImagesField } from './ItemImagesField';
import { ManageNamesDialog } from './ManageNamesDialog';
import { VariantsTable } from './VariantsTable';

export interface ItemFormProps {
  title: string;
  /** What the form starts with. Later changes are ignored. */
  initial: ItemFormValues;
  currency: string;
  options: ItemOptions;
  /** Only for a shop that is registered for GST. */
  taxes: TaxRates | null;
  onSave: (values: ItemFormValues) => void | Promise<void>;
  /** Change the saved lists at once. */
  onAddName: (list: ItemList, name: string) => Promise<unknown>;
  onRemoveName: (list: ItemList, id: string) => Promise<unknown>;
  onClose: () => void;
}

const LISTS = {
  category: { list: 'categories', label: 'Category', placeholder: 'Select a category', title: 'Manage Categories', noun: 'category' },
  brand: { list: 'brands', label: 'Brand', placeholder: 'Select or Add Brand', title: 'Manage Brands', noun: 'brand' },
  manufacturer: { list: 'manufacturers', label: 'Manufacturer', placeholder: 'Select or Add Manufacturer', title: 'Manage Manufacturers', noun: 'manufacturer' },
} as const;
type ListName = keyof typeof LISTS;

const row = { layout: 'horizontal' } as const;
const named = (name: string): Option => ({ value: name, label: name });

export function ItemForm({ title, initial, currency, options, taxes, onSave, onAddName, onRemoveName, onClose }: ItemFormProps) {
  const form = useForm<ItemFormValues>({ defaultValues: initial });
  const { control } = form;
  const { isDirty, isSubmitting } = form.formState;
  const confirm = useConfirm();
  const [managed, setManaged] = useState<ListName | null>(null);
  /** Typed into a dropdown. They are saved together with the item. */
  const [typed, setTyped] = useState<Record<'brand' | 'manufacturer', string[]>>({ brand: [], manufacturer: [] });
  const [kind, forSale, forPurchase, tracked] = useWatch({ control, name: ['kind', 'forSale', 'forPurchase', 'tracked'] });
  const goods = kind === 'goods';

  const namesOf = (list: ListName) => [...new Set([...options[LISTS[list].list].map(({ name }) => name), ...(list === 'category' ? [] : typed[list])])];
  const close = () => {
    if (!isDirty) return onClose();
    void confirm({ title: 'Leave without saving?', message: 'Your changes to this item will be lost.', confirmLabel: 'Leave', variant: 'danger', onConfirm: onClose });
  };

  const listField = (list: ListName) => {
    const { label, placeholder, title } = LISTS[list];
    return (
      <FormField
        control={control} name={list}
        render={(field) => (
          <Dropdown
            {...field} {...row} className="lg:max-w-xl" label={label} placeholder={placeholder} options={namesOf(list).map(named)} clearable
            {...(list !== 'category' && { onCreate: (name: string) => { setTyped((old) => ({ ...old, [list]: [...old[list], name] })); return named(name); } })}
            listAction={{ label: title, icon: Settings, onSelect: () => setManaged(list) }}
          />
        )}
      />
    );
  };

  return (
    <>
      <header className="sticky top-0 z-(--z-sticky) flex min-h-header shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-4 md:px-6">
        <h1 className="text-lg font-medium">{title}</h1>
        <IconButton icon={X} label="Close" onClick={close} />
      </header>
      <Form form={form} onSubmit={onSave} className="flex-1 gap-0">
        <div className="flex flex-col gap-6 border-b border-line bg-page px-4 py-5 md:px-6 xl:flex-row xl:gap-14">
          <div className="flex min-w-0 flex-col gap-3 xl:w-[46rem]">
            <FormField control={control} name="name" rules={{ validate: (name) => Boolean(name.trim()) || 'Enter the item name' }} render={(field) => <Input {...field} {...row} label="Name" maxLength={150} required />} />
            <FormField
              control={control} name="kind"
              render={(field) => (
                <RadioGroup {...field} {...row} label="Type" info="Goods are things you keep in stock. A service, such as a repair, has no stock." direction="horizontal" options={[{ value: 'goods', label: 'Goods' }, { value: 'service', label: 'Service' }]} />
              )}
            />
            {listField('category')}
            {goods && <>{listField('brand')}{listField('manufacturer')}</>}
          </div>
          <FormField control={control} name="images" render={({ value, onChange, error }) => <ItemImagesField value={value} onChange={onChange} error={error} />} />
        </div>

        <div className="flex flex-col divide-y divide-line px-4 pb-32 md:px-6">
          <Details form={form} currency={currency} units={options.units} goods={goods} forSale={forSale} forPurchase={forPurchase} />
          <Section title="Item Description">
            <Pair><FormField control={control} name="description" render={(field) => <Textarea {...field} {...row} label="Description" rows={3} maxLength={2000} />} /></Pair>
          </Section>
          <Section
            toggle={(
              <FormField
                control={control} name="forSale" rules={{ validate: (on, values) => on || values.forPurchase || 'Choose sales or purchase information, or both' }}
                render={(field) => <Checkbox {...field} label={<SectionTitle>Sales Information</SectionTitle>} />}
              />
            )}
          >
            {forSale && <SalesFields form={form} currency={currency} taxes={taxes} />}
          </Section>
          <Section toggle={<FormField control={control} name="forPurchase" render={(field) => <Checkbox {...field} label={<SectionTitle>Purchase Information</SectionTitle>} />} />}>
            {forPurchase && (
              <Pair>
                <FormField control={control} name="costPrice" rules={{ validate: (price) => price !== null || 'Enter the cost price' }} render={(field) => <CurrencyInput {...field} {...row} label="Cost Price" currency={currency} required />} />
                <FormField control={control} name="purchaseAccount" rules={{ required: 'Select an account' }} render={(field) => <Dropdown {...field} {...row} label="Account" options={PURCHASE_ACCOUNTS} searchable required />} />
                <FormField control={control} name="purchaseDescription" render={(field) => <Textarea {...field} {...row} label="Description" rows={2} maxLength={2000} />} />
                <FormField control={control} name="vendor" render={(field) => <Dropdown {...field} {...row} label="Preferred Vendor" placeholder="Select a vendor" options={[]} searchable emptyText="You have no vendors yet." />} />
              </Pair>
            )}
          </Section>
          {goods && (
            <>
              <Section
                toggle={(
                  <FormField
                    control={control} name="tracked"
                    render={(field) => <Checkbox {...field} label={<SectionTitle>Track Inventory for this item</SectionTitle>} description="You cannot change this after the first sale or purchase of the item." />}
                  />
                )}
              >
                {tracked && (
                  <Pair>
                    <FormField control={control} name="inventoryAccount" rules={{ required: 'Select an account' }} render={(field) => <Dropdown {...field} {...row} label="Inventory Account" placeholder="Select an account" options={INVENTORY_ACCOUNTS} searchable required />} />
                    <FormField control={control} name="valuation" rules={{ required: 'Select a method' }} render={(field) => <Dropdown {...field} {...row} label="Inventory Valuation Method" options={VALUATIONS} required />} />
                    <FormField control={control} name="reorderPoint" render={(field) => <NumberInput {...field} {...row} label="Reorder Point" info="When the stock falls to this number, it is time to buy more." min={0} precision={3} hideStepper />} />
                  </Pair>
                )}
              </Section>
              <Section title="Cancellation and Returns">
                <FormField
                  control={control} name="returnable"
                  render={(field) => <RadioGroup {...field} {...row} label="Returnable Item" info="Whether customers may bring this item back." direction="horizontal" options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} />}
                />
              </Section>
              <Section title="Fulfilment Details">
                <Pair>
                  <FormField control={control} name="dimensions" render={(field) => <MeasureInput {...field} {...row} label="Dimensions" parts={['Length', 'Width', 'Height']} units={LENGTH_UNITS} helperText="(Length X Width X Height)" />} />
                  <FormField control={control} name="weight" render={(field) => <MeasureInput {...field} {...row} label="Weight" units={WEIGHT_UNITS} />} />
                </Pair>
              </Section>
            </>
          )}
        </div>
        <FormFooter>
          <Button type="submit" isLoading={isSubmitting}>Save</Button>
          <Button variant="outline" onClick={close}>Cancel</Button>
        </FormFooter>
      </Form>
      {/* Outside the form: its own form would submit this one too. */}
      {managed && (
        <ManageNamesDialog
          title={LISTS[managed].title} noun={LISTS[managed].noun} names={options[LISTS[managed].list]} onClose={() => setManaged(null)}
          onAdd={async (name) => {
            await onAddName(LISTS[managed].list, name);
            form.setValue(managed, name, { shouldDirty: true });
          }}
          onRemove={async ({ id, name }) => {
            await onRemoveName(LISTS[managed].list, id);
            if (form.getValues(managed) === name) form.setValue(managed, null);
          }}
        />
      )}
    </>
  );
}

const SectionTitle = ({ children }: { children: ReactNode }) => <span className="text-base font-medium">{children}</span>;

const Section = ({ title, toggle, children }: { title?: string; toggle?: ReactNode; children: ReactNode }) => (
  <section className="flex flex-col gap-4 py-6">
    {title ? <h2 className="text-base font-medium">{title}</h2> : toggle}
    {children}
  </section>
);

/** Two columns of fields on a wide screen. */
const Pair = ({ children }: { children: ReactNode }) => <div className="grid max-w-6xl items-start gap-x-14 gap-y-4 xl:grid-cols-2">{children}</div>;

interface PartProps {
  form: UseFormReturn<ItemFormValues>;
  currency: string;
}

function Details({ form, currency, units, goods, forSale, forPurchase }: PartProps & { units: ItemOptions['units']; goods: boolean; forSale: boolean; forPurchase: boolean }) {
  const { control } = form;
  const [structure, attributes] = useWatch({ control, name: ['structure', 'attributes'] });
  const [identifiers, setIdentifiers] = useState<IdentifierType[]>(() => IDENTIFIERS.map(({ type }) => type).filter((type) => form.getValues(`identifiers.${type}`)));
  const withVariants = goods && structure === 'variants';
  const names = withVariants ? variantNames(attributes) : [];
  const left = IDENTIFIERS.filter(({ type }) => !identifiers.includes(type));
  return (
    <Section title="Item Details">
      {goods && (
        <FormField
          control={control} name="structure"
          render={(field) => (
            <RadioGroup {...field} {...row} label="Item Type" direction="horizontal" variant="card" controlClassName="max-w-md" options={[{ value: 'single', label: 'Single Item' }, { value: 'variants', label: 'Contains Variants' }]} />
          )}
        />
      )}
      <Pair>
        <FormField
          control={control} name="unit" rules={{ validate: (unit) => !goods || Boolean(unit) || 'Select a unit' }}
          render={(field) => <Dropdown {...field} {...row} label="Unit" info="How the item is counted or weighed when you sell it." placeholder="Select or type to add" options={units.map(({ code, name }) => UNITS.find(({ value }) => value === code) ?? { value: code, label: name })} onCreate={named} required={goods} />}
        />
        {!withVariants && (
          <>
            <FormField control={control} name="sku" render={(field) => <Input {...field} {...row} label="SKU" info="Your own short code for the item. Every item needs a different one." maxLength={60} />} />
            {identifiers.map((type) => {
              const identifier = IDENTIFIERS.find((other) => other.type === type);
              if (!identifier) return null;
              const { label, info, pattern, problem } = identifier;
              return (
                <div key={type} className="flex items-start gap-1">
                  <FormField
                    control={control} name={`identifiers.${type}`} rules={{ validate: (code) => !code || !pattern || pattern.test(code.trim()) || problem }}
                    render={(field) => <Input {...field} {...row} className="flex-1" label={label} info={info} maxLength={70} />}
                  />
                  <IconButton
                    icon={X} label={`Remove ${label}`} className="max-md:mt-6.5"
                    onClick={() => {
                      form.setValue(`identifiers.${type}`, '');
                      setIdentifiers(identifiers.filter((other) => other !== type));
                    }}
                  />
                </div>
              );
            })}
          </>
        )}
      </Pair>
      {!withVariants && left.length > 0 && (
        <DropdownMenu
          items={left.map(({ type, label }) => ({ label, onSelect: () => setIdentifiers([...identifiers, type]) }))}
          trigger={(props) => (
            <button type="button" {...props} className="flex min-h-8 items-center gap-1.5 self-start rounded-md text-sm text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
              <CirclePlus aria-hidden className="size-4" />Add Identifier
            </button>
          )}
        />
      )}
      {withVariants && (
        <div className="flex max-w-6xl flex-col gap-5">
          <RepeatableFields
            control={control} name="attributes" label="Attributes" itemLabel="Attribute" newItem={{ name: '', options: [] }} min={1} max={3}
            render={(index) => (
              <div className="grid gap-3 md:grid-cols-[14rem_1fr]">
                <FormField control={control} name={`attributes.${index}.name`} rules={{ validate: (name) => Boolean(name.trim()) || 'Enter a name' }} render={(field) => <Input {...field} label="Name" placeholder="e.g. Size" maxLength={40} required />} />
                <FormField control={control} name={`attributes.${index}.options`} rules={{ validate: (options) => options.length > 0 || 'Add at least one option' }} render={(field) => <TagsInput {...field} label="Options" placeholder="e.g. Small, then press Enter" required />} />
              </div>
            )}
          />
          {names.length > 0 && (
            <FormField
              control={control} name="variants"
              rules={{
                validate: (variants) => {
                  if (names.length > MAX_VARIANTS) return `An item can have up to ${MAX_VARIANTS} variants. These options make ${names.length}.`;
                  const sku = repeatedSku(names, variants);
                  return !sku || `Two variants have the SKU ${sku}`;
                },
              }}
              render={({ value, onChange, error }) => (
                <VariantsTable names={names.slice(0, MAX_VARIANTS)} value={value} onChange={onChange} currency={currency} forSale={forSale} forPurchase={forPurchase} error={error} />
              )}
            />
          )}
        </div>
      )}
    </Section>
  );
}

function SalesFields({ form, currency, taxes }: PartProps & { taxes: TaxRates | null }) {
  const { control, formState: { defaultValues } } = form;
  // An inactive tax stays on the items that already have it.
  const options = [{ value: NO_TAX, label: 'No tax' }, ...(taxes?.rates.filter((rate) => rate.active || rate.id === defaultValues?.taxRateId).map(({ id, name, ratePercent }) => ({ value: id, label: `${name} [${ratePercent}%]` })) ?? [])];
  return (
    <Pair>
      <FormField
        control={control} name="sellingPrice"
        rules={{ validate: (price, { mrp }) => (price === null ? 'Enter the selling price' : mrp === null || price <= mrp || 'The selling price cannot be higher than the MRP') }}
        render={(field) => <CurrencyInput {...field} {...row} label="Selling Price" currency={currency} required {...(taxes && { helperText: taxes.pricesIncludeTax ? 'Tax is included in this price.' : 'Tax is added to this price.' })} />}
      />
      <FormField control={control} name="mrp" render={(field) => <CurrencyInput {...field} {...row} label="MRP" info="The maximum retail price printed on the pack." currency={currency} />} />
      {taxes && (
        <>
          <FormField control={control} name="taxRateId" rules={{ required: 'Select a tax' }} render={(field) => <Dropdown {...field} {...row} label="Tax" options={options} required />} />
          <FormField
            control={control} name="hsnCode" rules={{ validate: (code) => !code || /^(\d{4}|\d{6}|\d{8})$/.test(code.trim()) || 'Enter 4, 6 or 8 digits' }}
            render={(field) => <Input {...field} {...row} label="HSN / SAC Code" info="The GST code of the goods or service. It is printed on GST invoices." inputMode="numeric" maxLength={8} />}
          />
        </>
      )}
      <FormField control={control} name="salesAccount" rules={{ required: 'Select an account' }} render={(field) => <Dropdown {...field} {...row} label="Account" options={SALES_ACCOUNTS} searchable required />} />
      <FormField control={control} name="salesDescription" render={(field) => <Textarea {...field} {...row} label="Description" rows={2} maxLength={2000} />} />
    </Pair>
  );
}
