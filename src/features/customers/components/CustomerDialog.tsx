import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { Input, PhoneInput, phoneRule } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useMoney } from '@/features/onboarding';
import { gstinRule } from '@/features/organization/utils/rules';
import { useSaveCustomer } from '../hooks/useCustomers';
import type { Customer, CustomerRequest } from '../services/customers.service';

interface CustomerDialogProps {
  /** Null: a new one. */
  customer: Customer | null;
  /** What was typed before, for a new one. */
  start?: Partial<CustomerRequest>;
  onSaved?: (customer: Customer) => void;
  onClose: () => void;
}

export function CustomerDialog({ customer, start, onSaved, onClose }: CustomerDialogProps) {
  const save = useSaveCustomer(customer?.id);
  const india = useMoney().currency === 'INR';
  const { name, phone, taxNumber, address } = { name: '', phone: '', taxNumber: '', address: '', ...start, ...customer };
  const form = useForm<CustomerRequest>({ defaultValues: { name, phone, taxNumber, address } });
  return (
    <Modal open onClose={onClose} title={customer ? 'Edit Customer' : 'New Customer'} busy={save.isPending} fullScreenOnMobile>
      <Form
        form={form}
        onSubmit={async (values) => {
          const saved = await save.mutateAsync({ name: values.name.trim(), phone: values.phone, taxNumber: values.taxNumber.trim().toUpperCase(), address: values.address.trim() });
          toast.success(`${saved.name} is saved.`);
          onSaved?.(saved);
          onClose();
        }}
      >
        <FormField control={form.control} name="name" rules={{ validate: (value) => Boolean(value.trim()) || 'Enter the name' }} render={(field) => <Input {...field} label="Name" placeholder="Person or business" maxLength={100} required />} />
        <FormField control={form.control} name="phone" rules={{ validate: phoneRule() }} render={(field) => <PhoneInput {...field} label="Phone" optionalText="optional" {...(india && { defaultCountry: 'IN' })} />} />
        <FormField
          control={form.control} name="taxNumber" {...(india && { rules: { validate: gstinRule } })}
          render={(field) => <Input {...field} label={india ? 'GSTIN' : 'Tax number'} placeholder={india ? '15 characters, e.g. 33ABCDE1234F1Z5' : 'Enter the tax number'} optionalText="optional" helperText="For a business that wants its number on the bill." maxLength={india ? 15 : 30} />}
        />
        <FormField control={form.control} name="address" render={(field) => <Input {...field} label="Address" placeholder="Door no, street, town" optionalText="optional" helperText="Printed on the bill." maxLength={200} />} />
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
