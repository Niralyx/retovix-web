import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { Input } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useChangeExpenses } from '../hooks/useExpenses';
import { expensesService, type ExpenseCategory } from '../services/expenses.service';

/** Null adds a new one. */
export function CategoryDialog({ category, onClose }: { category: ExpenseCategory | null; onClose: () => void }) {
  const change = useChangeExpenses();
  const form = useForm({ defaultValues: { name: category?.name ?? '', description: category?.description ?? '' } });
  return (
    <Modal open onClose={onClose} title={category ? 'Edit Category' : 'New Category'} busy={change.isPending}>
      <Form
        form={form}
        onSubmit={async (values) => {
          const request = { name: values.name.trim(), description: values.description.trim(), active: category?.active ?? true };
          await change.mutateAsync(() => (category ? expensesService.updateCategory(category.id, request) : expensesService.addCategory(request)));
          toast.success(`${request.name} is saved.`);
          onClose();
        }}
      >
        <FormField control={form.control} name="name" rules={{ validate: (value) => Boolean(value.trim()) || 'Enter the name' }} render={(field) => <Input {...field} label="Name" placeholder="e.g. Gas cylinders" maxLength={60} required {...(category?.records && { helperText: 'All its expenses will show the new name.' })} />} />
        <FormField control={form.control} name="description" render={(field) => <Input {...field} label="Description" placeholder="e.g. For the oven" maxLength={200} optionalText="optional" />} />
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
