import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { Alert } from '@/components/ui/alert';
import { Input } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useMoney } from '@/features/onboarding';
import { useCancelSale } from '../hooks/useSales';
import type { Sale } from '../services/sales.service';
import { METHOD_LABELS } from '../utils/sales-text';

/** For a bill that was a mistake. The whole bill goes back, with its money. */
export function CancelSaleDialog({ sale: { id, number, payments }, onClose }: { sale: Sale; onClose: () => void }) {
  const { format } = useMoney();
  const cancel = useCancelSale(id);
  const form = useForm({ defaultValues: { reason: '' } });
  return (
    <Modal open onClose={onClose} title={`Cancel bill ${number}?`} busy={cancel.isPending}>
      <Form
        form={form}
        onSubmit={async ({ reason }) => {
          await cancel.mutateAsync(reason.trim());
          toast.success(`Bill ${number} is cancelled.`);
          onClose();
        }}
      >
        <p className="text-sm text-muted">All its items go back into the stock. The bill stays in the list, marked as cancelled, and its number is not used again.</p>
        {payments.length > 0 && (
          <Alert variant="warning" title="Give the money back">
            {payments.map(({ method, amount }) => `${format(amount)} by ${METHOD_LABELS[method]}`).join(', ')}.{payments.some(({ method }) => method !== 'cash') && ' Send UPI and card money back yourself: Retovix only writes it down.'}
          </Alert>
        )}
        <FormField control={form.control} name="reason" rules={{ validate: (value) => Boolean(value.trim()) || 'Write down the reason' }} render={(field) => <Input {...field} label="Reason" placeholder="e.g. Billed twice" maxLength={200} required />} />
        <FormActions submitLabel="Cancel Bill" cancelLabel="Keep Bill" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
