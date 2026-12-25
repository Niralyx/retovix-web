import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { Dropdown, MultiDropdown } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useChangeStaff } from '../hooks/useStaff';
import { staffService, type Member, type Staff } from '../services/staff.service';
import { asksForStores, roleOptions, storesField, storesOf } from './access-fields';

/** Changes the role and the stores of a person. */
export function AccessDialog({ member, staff, onClose }: { member: Member; staff: Staff; onClose: () => void }) {
  const change = useChangeStaff();
  const form = useForm<{ role: string | null; branchIds: string[] }>({ defaultValues: { role: member.role, branchIds: member.branchIds ?? [] } });
  return (
    <Modal open onClose={onClose} title={`Access of ${member.name}`} description="The change works from their next click." busy={change.isPending}>
      <Form
        form={form}
        onSubmit={async ({ role, branchIds }) => {
          await change.mutateAsync(() => staffService.change(member.id, { role: role ?? '', branchIds: storesOf(branchIds, staff) }));
          toast.success(`The access of ${member.name} is saved.`);
          onClose();
        }}
      >
        <FormField control={form.control} name="role" rules={{ required: 'Select a role' }} render={(field) => <Dropdown {...field} label="Role" options={roleOptions(staff)} required />} />
        {asksForStores(staff) && <FormField control={form.control} name="branchIds" render={(field) => <MultiDropdown {...field} {...storesField(staff)} />} />}
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
