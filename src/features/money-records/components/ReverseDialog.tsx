import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { Input } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useMoney } from '@/features/onboarding';
import { useChangeRecords } from '../hooks/useRecords';
import { useRecordKind } from '../hooks/useRecordKind';
import type { MoneyRecord } from '../services/money-records.service';

/** For an approved one that was a mistake. */
export function ReverseDialog({ record: { id, number, amount, account, register }, onClose }: { record: MoneyRecord; onClose: () => void }) {
  const { one, service, reversed, moveBack } = useRecordKind();
  const { format } = useMoney();
  const change = useChangeRecords();
  const form = useForm({ defaultValues: { reason: '' } });
  return (
    <Modal open onClose={onClose} title={`Reverse ${number}?`} busy={change.isPending}>
      <Form
        form={form}
        onSubmit={async ({ reason }) => {
          await change.mutateAsync(() => service.reverse(id, reason.trim()));
          toast.success(`${number} is reversed.`);
          onClose();
        }}
      >
        <p className="text-sm text-muted">{reversed(format(amount), account)} It stays in the list, marked as reversed.{register && ` ${moveBack(register, format(amount))}`}</p>
        <FormField control={form.control} name="reason" rules={{ validate: (value) => Boolean(value.trim()) || 'Write down the reason' }} render={(field) => <Input {...field} label="Reason" placeholder="e.g. Entered twice" maxLength={200} required />} />
        <FormActions submitLabel={`Reverse ${one}`} cancelLabel={`Keep ${one}`} onCancel={onClose} />
      </Form>
    </Modal>
  );
}
