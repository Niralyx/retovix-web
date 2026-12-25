import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { Checkbox, Dropdown, Input } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useChangeRegisters } from '../hooks/useRegisters';
import { registersService, type Register, type Registers } from '../services/registers.service';

/** "C1", or the next code that is free. */
function nextCode(registers: Register[]) {
  let number = registers.length + 1;
  while (registers.some(({ code }) => code === `C${number}`)) number += 1;
  return `C${number}`;
}

/** Adds a register, or changes the given one. */
export function RegisterDialog({ register, data: { registers, branches }, onClose }: { register: Register | null; data: Registers; onClose: () => void }) {
  const change = useChangeRegisters<Registers>();
  const form = useForm<{ name: string; code: string; branchId: string | null; active: boolean }>({
    defaultValues: register ? { name: register.name, code: register.code, branchId: register.branchId, active: register.active } : { name: '', code: nextCode(registers), branchId: branches[0]?.id ?? null, active: true },
  });
  const stores = register && !branches.some(({ id }) => id === register.branchId) ? [...branches, { id: register.branchId, name: register.branch }] : branches;
  return (
    <Modal open onClose={onClose} title={register ? 'Edit Register' : 'New Register'} description="A register is one billing counter of your store." busy={change.isPending}>
      <Form
        form={form}
        onSubmit={async ({ name, code, branchId, active }) => {
          const request = { name: name.trim(), code: code.trim().toUpperCase(), branchId: branchId ?? '', active };
          await change.mutateAsync(() => (register ? registersService.update(register.id, request) : registersService.add(request)));
          toast.success(`${request.name} is saved.`);
          onClose();
        }}
      >
        <FormField control={form.control} name="name" rules={{ validate: (value) => Boolean(value.trim()) || 'Enter the register name' }} render={(field) => <Input {...field} label="Register Name" placeholder="e.g. Counter 1" maxLength={50} required />} />
        <FormField
          control={form.control} name="code" rules={{ validate: (value) => /^[a-z0-9]{1,6}$/i.test(value.trim()) || 'Use 1 to 6 letters or numbers' }}
          render={(field) => <Input {...field} label="Register Code" placeholder="e.g. C1" helperText="Short, for the bill numbers of this register." maxLength={6} required />}
        />
        {stores.length > 1 && (
          <FormField
            control={form.control} name="branchId" rules={{ validate: (value) => Boolean(value) || 'Select a store' }}
            render={(field) => <Dropdown {...field} label="Store" required options={stores.map(({ id, name }) => ({ value: id, label: name }))} {...(register?.used && { disabled: true, helperText: 'A used register stays in its store.' })} />}
          />
        )}
        {register && <FormField control={form.control} name="active" render={(field) => <Checkbox {...field} label="Active" helperText="An inactive register cannot be opened." />} />}
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
