import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { Input } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { StartIn } from './StartIn';

/** Parks the open bill, so that the next customer can be served. */
export function HoldDialog({ name: start, onHold, onClose }: { name: string; onHold: (name: string) => Promise<void>; onClose: () => void }) {
  const form = useForm({ defaultValues: { name: start.slice(0, 60) } });
  return (
    <Modal open onClose={onClose} title="Hold this bill" size="sm" initialFocus={-1}>
      <Form form={form} onSubmit={({ name }) => onHold(name.trim())}>
        <FormField control={form.control} name="name" render={(field) => <Input {...field} label="Name or note" optionalText="optional" placeholder="e.g. Blue shirt" maxLength={60} helperText="Helps you to find the bill again. Every register of this store can take it back." />} />
        <StartIn focus={() => form.setFocus('name')} />
        <FormActions submitLabel="Hold Bill" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
