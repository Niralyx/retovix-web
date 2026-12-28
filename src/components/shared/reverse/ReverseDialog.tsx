import type { ReactNode } from 'react';
import { useForm, useFormState } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { Input } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';

interface ReverseDialogProps {
  number: string;
  /** What it is: "Expense". */
  noun: string;
  /** What will happen. */
  children: ReactNode;
  onReverse: (reason: string) => Promise<unknown>;
  onClose: () => void;
}

/** For money that was saved by mistake. It stays in its list, with a reason. */
export function ReverseDialog({ number, noun, children, onReverse, onClose }: ReverseDialogProps) {
  const form = useForm({ defaultValues: { reason: '' } });
  const { isSubmitting } = useFormState({ control: form.control });
  return (
    <Modal open onClose={onClose} title={`Reverse ${number}?`} busy={isSubmitting}>
      <Form
        form={form}
        onSubmit={async ({ reason }) => {
          await onReverse(reason.trim());
          toast.success(`${number} is reversed.`);
          onClose();
        }}
      >
        <p className="text-sm text-muted">{children}</p>
        <FormField control={form.control} name="reason" rules={{ validate: (value) => Boolean(value.trim()) || 'Write down the reason' }} render={(field) => <Input {...field} label="Reason" placeholder="e.g. Entered twice" maxLength={200} required />} />
        <FormActions submitLabel={`Reverse ${noun}`} cancelLabel={`Keep ${noun}`} onCancel={onClose} />
      </Form>
    </Modal>
  );
}
