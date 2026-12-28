import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { Input } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useChangeRecords } from '../hooks/useRecords';
import { useRecordKind } from '../hooks/useRecordKind';
import type { MoneyCategory } from '../services/money-records.service';

/** Null adds a new one. */
export function CategoryDialog({ category, onClose }: { category: MoneyCategory | null; onClose: () => void }) {
  const { service, examples } = useRecordKind();
  const change = useChangeRecords();
  const form = useForm({ defaultValues: { name: category?.name ?? '', description: category?.description ?? '' } });
  return (
    <Modal open onClose={onClose} title={category ? 'Edit Category' : 'New Category'} busy={change.isPending}>
      <Form
        form={form}
        onSubmit={async (values) => {
          const request = { name: values.name.trim(), description: values.description.trim(), active: category?.active ?? true };
          await change.mutateAsync(() => (category ? service.updateCategory(category.id, request) : service.addCategory(request)));
          toast.success(`${request.name} is saved.`);
          onClose();
        }}
      >
        <FormField control={form.control} name="name" rules={{ validate: (value) => Boolean(value.trim()) || 'Enter the name' }} render={(field) => <Input {...field} label="Name" placeholder={examples.category} maxLength={60} required {...(category?.records && { helperText: 'Everything that uses it will show the new name.' })} />} />
        <FormField control={form.control} name="description" render={(field) => <Input {...field} label="Description" placeholder={examples.categoryNote} maxLength={200} optionalText="optional" />} />
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
