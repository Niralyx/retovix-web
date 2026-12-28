import { useForm, useWatch } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { CurrencyInput, DatePicker, Input, RadioGroup } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useMoney } from '@/features/onboarding';
import { useChangeAccounts } from '../hooks/useAccounts';
import { accountsService, type Account, type AccountKind } from '../services/accounts.service';
import { ACCOUNT_KINDS, KIND_OPTIONS, last4Rule, LOWEST } from './account-kinds';

interface AccountDialogProps {
  /** Null: a new one. */
  account: Account | null;
  today: string;
  startDate: string;
  onClose: () => void;
}
interface Values {
  kind: AccountKind;
  name: string;
  last4: string;
  openingBalance: number | null;
  openedOn: string | null;
}

export function AccountDialog({ account, today, startDate, onClose }: AccountDialogProps) {
  const change = useChangeAccounts();
  const { currency } = useMoney();
  const form = useForm<Values>({ defaultValues: { kind: account?.kind ?? 'bank', name: account?.name ?? '', last4: account?.last4 ?? '', openingBalance: account?.openingBalance ?? null, openedOn: account?.openedOn ?? today } });
  const { control } = form;
  const kind = useWatch({ control, name: 'kind' });
  return (
    <Modal open onClose={onClose} title={account ? 'Edit Account' : 'New Account'} busy={change.isPending} fullScreenOnMobile>
      <Form
        form={form}
        onSubmit={async (values) => {
          const request = { name: values.name.trim(), last4: kind === 'cash' ? '' : values.last4.trim(), openingBalance: values.openingBalance ?? 0, openedOn: values.openedOn ?? '' };
          await change.mutateAsync(() => (account ? accountsService.update(account.id, request) : accountsService.add({ ...request, kind })));
          toast.success(`${request.name} is saved.`);
          onClose();
        }}
      >
        {!account && <FormField control={control} name="kind" render={(field) => <RadioGroup {...field} label="Kind" direction="horizontal" options={KIND_OPTIONS} variant="segmented" />} />}
        <FormField control={control} name="name" rules={{ validate: (value) => Boolean(value.trim()) || 'Enter the name' }} render={(field) => <Input {...field} label="Name" placeholder={ACCOUNT_KINDS[kind].example} maxLength={60} required />} />
        {kind !== 'cash' && <FormField control={control} name="last4" rules={{ validate: last4Rule }} render={(field) => <Input {...field} label="Last 4 Digits" placeholder="e.g. 4821" inputMode="numeric" maxLength={4} optionalText="optional" />} />}
        <FormField control={control} name="openedOn" rules={{ required: 'Choose a date' }} render={(field) => <DatePicker {...field} label="Start Date" min={startDate} max={today} required />} />
        <FormField
          control={control} name="openingBalance" rules={{ validate: (value) => value !== null || 'Enter the balance, or 0' }}
          render={(field) => <CurrencyInput {...field} label="Start Balance" currency={currency} min={kind === 'cash' ? 0 : LOWEST} helperText="What was there in the morning of the start date." required />}
        />
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
