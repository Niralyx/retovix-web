import { useForm, useWatch } from 'react-hook-form';
import { Form, FormField, FormSection, RepeatableFields } from '@/components/form';
import { Alert } from '@/components/ui/alert';
import { CurrencyInput, Dropdown, Input, PercentInput, TagsInput, type Option } from '@/components/ui/fields';
import type { CatalogSetupData, StarterProductItem } from '../../types/onboarding.types';
import { StepActions } from './StepActions';

const UNIT_OPTIONS: Option<string>[] = [
  { value: 'piece', label: 'Piece (pcs)' },
  { value: 'kg', label: 'Kilogram (kg)' },
  { value: 'g', label: 'Gram (g)' },
  { value: 'pack', label: 'Pack' },
  { value: 'box', label: 'Box' },
  { value: 'l', label: 'Litre (L)' },
  { value: 'ml', label: 'Millilitre (ml)' },
];

const emptyProduct: StarterProductItem = { name: '', sku: '', category: null, unit: 'piece', price: null, taxRate: null };

interface Props {
  initial: CatalogSetupData;
  currency: string;
  isSaving: boolean;
  onBack: () => void;
  onSave: (values: CatalogSetupData) => Promise<void>;
}

export function StepProducts({ initial, currency, isSaving, onBack, onSave }: Props) {
  const form = useForm<CatalogSetupData>({
    // The first product is already open to fill in.
    defaultValues: initial.starterProducts.length ? initial : { ...initial, starterProducts: [emptyProduct] },
  });
  const categories = useWatch({ control: form.control, name: 'categories' }) ?? [];
  const categoryOptions: Option<string>[] = categories.map((c) => ({ value: c, label: c }));

  return (
    <Form form={form} onSubmit={onSave}>
      <FormSection
        title="Categories & starter products"
        description="Add a few everyday items now so your cashiers can test billing right away."
        columns={1}
      >
        <FormField
          control={form.control}
          name="categories"
          rules={{ validate: (list) => (list.length > 0 ? true : 'Add at least one category') }}
          render={(field) => (
            <TagsInput
              {...field}
              label="Categories"
              placeholder="Type category name and press Enter"
              helperText="Press Enter or comma after each category."
              required
              clearable
            />
          )}
        />
      </FormSection>

      <RepeatableFields
        control={form.control}
        name="starterProducts"
        label="Starter products"
        itemLabel="Product"
        newItem={{ ...emptyProduct, category: categories[0] ?? null }}
        min={1}
        render={(index) => (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <FormField
              control={form.control}
              name={`starterProducts.${index}.name`}
              rules={{ required: 'Enter product name' }}
              render={(f) => <Input {...f} label="Product name" placeholder="e.g. Whole Wheat Bread" required />}
            />
            <FormField
              control={form.control}
              name={`starterProducts.${index}.sku`}
              rules={{ required: 'Enter SKU or barcode' }}
              render={(f) => <Input {...f} label="SKU / barcode" placeholder="e.g. BAK-102" required />}
            />
            <FormField
              control={form.control}
              name={`starterProducts.${index}.category`}
              rules={{ required: 'Choose a category' }}
              render={(f) => (
                <Dropdown {...f} label="Category" options={categoryOptions} placeholder="Select category" required />
              )}
            />
            <FormField
              control={form.control}
              name={`starterProducts.${index}.unit`}
              rules={{ required: 'Choose a unit' }}
              render={(f) => <Dropdown {...f} label="Unit" options={UNIT_OPTIONS} required />}
            />
            <FormField
              control={form.control}
              name={`starterProducts.${index}.price`}
              rules={{ required: 'Enter selling price' }}
              render={(f) => <CurrencyInput {...f} currency={currency} label="Selling price" placeholder="0.00" required />}
            />
            <FormField
              control={form.control}
              name={`starterProducts.${index}.taxRate`}
              render={(f) => <PercentInput {...f} label="Tax rate" placeholder="5" min={0} max={100} />}
            />
          </div>
        )}
      />

      <Alert variant="info">
        Have a full catalogue spreadsheet? You can bulk-import CSV/Excel products later from Products &rarr; Import.
      </Alert>

      <StepActions onBack={onBack} isSaving={isSaving} />
    </Form>
  );
}
