import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { Input } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useMoney } from '@/features/onboarding';
import { useChangeExpenses } from '../hooks/useExpenses';
import { expensesService, type Expense } from '../services/expenses.service';

/** For an approved expense that was a mistake. */
export function ReverseDialog({ expense: { id, number, amount, account, register }, onClose }: { expense: Expense; onClose: () => void }) {
  const { format } = useMoney();
  const change = useChangeExpenses();
  const form = useForm({ defaultValues: { reason: '' } });
  return (
    <Modal open onClose={onClose} title={`Reverse ${number}?`} busy={change.isPending}>
      <Form
        form={form}
        onSubmit={async ({ reason }) => {
          await change.mutateAsync(() => expensesService.reverse(id, reason.trim()));
          toast.success(`${number} is reversed.`);
          onClose();
        }}
      >
        <p className="text-sm text-muted">{format(amount)} goes back into {account} today. The expense stays in the list, marked as reversed.{register && ` If ${register} is still open, put the cash back into its drawer.`}</p>
        <FormField control={form.control} name="reason" rules={{ validate: (value) => Boolean(value.trim()) || 'Write down the reason' }} render={(field) => <Input {...field} label="Reason" placeholder="e.g. Entered twice" maxLength={200} required />} />
        <FormActions submitLabel="Reverse Expense" cancelLabel="Keep Expense" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
