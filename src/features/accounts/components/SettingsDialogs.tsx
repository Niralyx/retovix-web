import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { DatePicker, Dropdown } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useChangeAccounts } from '../hooks/useAccounts';
import { accountsService, type Account, type SalesRoute } from '../services/accounts.service';
import { nameOf } from './account-kinds';

interface SalesDialogProps {
  accounts: Account[];
  sales: SalesRoute;
  today: string;
  startDate: string;
  onClose: () => void;
}
const METHODS = [['cash', 'Cash'], ['upi', 'UPI'], ['card', 'Card']] as const;

/** Which account the money of bills goes to. */
export function SalesDialog({ accounts, sales, today, startDate, onClose }: SalesDialogProps) {
  const change = useChangeAccounts();
  const form = useForm<{ [K in keyof SalesRoute]: string | null }>({ defaultValues: { ...sales, from: today } });
  return (
    <Modal open onClose={onClose} title="Where Sales Go" busy={change.isPending} fullScreenOnMobile>
      <Form
        form={form}
        onSubmit={async ({ from, cash, upi, card }) => {
          await change.mutateAsync(() => accountsService.setSales({ from: from ?? '', cash: cash ?? '', upi: upi ?? '', card: card ?? '' }));
          toast.success('Saved.');
          onClose();
        }}
      >
        {METHODS.map(([method, label]) => (
          <FormField
            key={method} control={form.control} name={method} rules={{ required: 'Choose an account' }}
            render={(field) => <Dropdown {...field} label={`${label} payments go to`} placeholder="Choose an account" options={accounts.filter(({ active, kind }) => active && (kind === 'cash') === (method === 'cash')).map((one) => ({ value: one.id, label: nameOf(one) }))} required />}
          />
        ))}
        <FormField control={form.control} name="from" rules={{ required: 'Choose a date' }} render={(field) => <DatePicker {...field} label="From" min={startDate} max={today} helperText="Bills and refunds from this day on. Earlier days keep their accounts." required />} />
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}

export function StartDateDialog({ today, startDate, onClose }: { today: string; startDate: string; onClose: () => void }) {
  const change = useChangeAccounts();
  const form = useForm<{ startDate: string | null }>({ defaultValues: { startDate } });
  return (
    <Modal open onClose={onClose} title="Start Date" busy={change.isPending}>
      <Form
        form={form}
        onSubmit={async (values) => {
          await change.mutateAsync(() => accountsService.setStartDate(values.startDate ?? ''));
          toast.success('The start date is saved.', { description: 'Check that the start balances are right for this day.' });
          onClose();
        }}
      >
        <FormField control={form.control} name="startDate" rules={{ required: 'Choose the start date' }} render={(field) => <DatePicker {...field} label="Start Date" max={today} helperText="Bills count from this day on. Accounts that began on the old date move with it; their start balances stay the same." required />} />
        <FormActions submitLabel="Save" onCancel={onClose} requireChanges />
      </Form>
    </Modal>
  );
}
