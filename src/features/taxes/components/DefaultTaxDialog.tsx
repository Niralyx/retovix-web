import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { Dropdown, Switch } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useChangeTaxRates } from '../hooks/useTaxes';
import { taxesService, type TaxRates } from '../services/taxes.service';

const NONE = 'none';

export function DefaultTaxDialog({ taxes, onClose }: { taxes: TaxRates; onClose: () => void }) {
  const change = useChangeTaxRates();
  const form = useForm<{ taxRateId: string | null; pricesIncludeTax: boolean }>({
    defaultValues: { taxRateId: taxes.rates.find((rate) => rate.isDefault)?.id ?? NONE, pricesIncludeTax: taxes.pricesIncludeTax },
  });
  const options = [{ value: NONE, label: 'No default tax' }, ...taxes.rates.filter((rate) => rate.active).map(({ id, name, ratePercent }) => ({ value: id, label: `${name} [${ratePercent}%]` }))];
  return (
    <Modal open onClose={onClose} title="Default tax" description="New items start with this tax. You can choose another one for each item." busy={change.isPending}>
      <Form
        form={form}
        onSubmit={async ({ taxRateId, pricesIncludeTax }) => {
          await change.mutateAsync(() => taxesService.saveDefault({ taxRateId: taxRateId === NONE ? null : taxRateId, pricesIncludeTax }));
          toast.success('Default tax saved.');
          onClose();
        }}
      >
        <FormField control={form.control} name="taxRateId" rules={{ required: 'Select a tax' }} render={(field) => <Dropdown {...field} label="Tax" options={options} required />} />
        <FormField
          control={form.control} name="pricesIncludeTax"
          render={(field) => <Switch {...field} label="Selling prices include tax" description="On: ₹100 on the shelf is ₹100 on the bill. Off: the tax is added to it." />}
        />
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
