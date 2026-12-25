import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { Input, RadioGroup } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import type { SetupList } from '../data/setup-lists';
import { useChangeItemSetup } from '../hooks/useItems';
import { itemsService, type NameInUse, type UnitInUse } from '../services/items.service';

interface SetupNameDialogProps {
  list: SetupList;
  /** Null adds a new one. */
  record: NameInUse | UnitInUse | null;
  onClose: () => void;
}

/** Adds or changes a category, unit, brand or manufacturer. */
export function SetupNameDialog({ list: { id: list, noun, example }, record, onClose }: SetupNameDialogProps) {
  const change = useChangeItemSetup();
  const form = useForm<{ name: string; decimals: number | null }>({
    defaultValues: { name: record?.name ?? '', decimals: record && 'decimals' in record ? record.decimals : 0 },
  });
  return (
    <Modal open onClose={onClose} title={`${record ? 'Edit' : 'New'} ${noun}`} busy={change.isPending}>
      <Form
        form={form}
        onSubmit={async (values) => {
          const name = values.name.trim();
          await change.mutateAsync(() => {
            if (list === 'units') {
              const unit = { name, decimals: values.decimals ?? 0 };
              return record ? itemsService.changeUnit(record.id, unit) : itemsService.addUnit(unit);
            }
            return record ? itemsService.renameName(list, record.id, name) : itemsService.addName(list, name);
          });
          toast.success(`${name} is saved.`);
          onClose();
        }}
      >
        <FormField
          control={form.control} name="name" rules={{ validate: (value) => Boolean(value.trim()) || 'Enter a name' }}
          render={(field) => <Input {...field} label="Name" placeholder={`e.g. ${example}`} maxLength={60} required {...(record?.items && { helperText: 'All items that use it will show the new name.' })} />}
        />
        {list === 'units' && (
          <FormField
            control={form.control} name="decimals"
            render={(field) => <RadioGroup {...field} label="How is it counted?" options={[{ value: 0, label: 'Whole numbers only', description: '1, 2, 3, such as pieces and boxes' }, { value: 3, label: 'Parts too', description: '0.5 or 1.25, such as kilograms and litres' }]} />}
          />
        )}
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
