import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Form, FormActions, FormField, FormGrid } from '@/components/form';
import { CurrencyInput, DatePicker, Dropdown, RadioGroup, Textarea } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { ACCOUNT_KINDS, nameOf } from '@/features/accounts/components/account-kinds';
import type { Account } from '@/features/accounts/services/accounts.service';
import { useMoney } from '@/features/onboarding';
import { useChangeTransfers } from '../hooks/useTransfers';
import { moneyTransfersService, type OpenRegister, type TransferKind } from '../services/money-transfers.service';

interface TransferDialogProps {
  accounts: Account[];
  registers: OpenRegister[];
  today: string;
  onClose: () => void;
}
interface Values {
  kind: TransferKind;
  /** An account, or a register: see REGISTER. */
  fromId: string | null;
  toId: string | null;
  amount: number | null;
  date: string | null;
  note: string;
}
/** Before the id of an open register in the list of accounts. */
const REGISTER = 'register:';
const isRegister = (value: string | null) => Boolean(value?.startsWith(REGISTER));
/** Short, so that all three fit on a phone. */
const CHOICES: { value: TransferKind; label: string }[] = [{ value: 'transfer', label: 'Transfer' }, { value: 'owner_in', label: 'Put in' }, { value: 'owner_out', label: 'Take out' }];
const NOTES: Record<TransferKind, string> = {
  transfer: 'e.g. Deposit slip 4471', owner_in: 'e.g. From my savings, for the new oven', owner_out: 'e.g. For the household',
};
const HINTS: Record<TransferKind, string> = {
  transfer: 'Between two accounts of the business. If the bank keeps a fee, add it as an expense.', owner_in: 'Your own money for the business. It is not income.', owner_out: 'Money of the business for yourself. It is not an expense.',
};

/** Moves money. It cannot be changed later, only reversed. */
export function TransferDialog({ accounts, registers, today, onClose }: TransferDialogProps) {
  const change = useChangeTransfers();
  const { currency, format } = useMoney();
  /** Saving again after a lost answer does not save it twice. */
  const [requestId] = useState(() => crypto.randomUUID());
  const form = useForm<Values>({ defaultValues: { kind: 'transfer', fromId: null, toId: null, amount: null, date: today, note: '' } });
  const { control } = form;
  const [kind, fromId, toId] = useWatch({ control, name: ['kind', 'fromId', 'toId'] });
  const from = kind === 'owner_in' ? null : fromId;
  const to = kind === 'owner_out' ? null : toId;
  const drawer = [from, to].find(isRegister);
  const chosen = accounts.filter(({ id }) => id === from || id === to);
  const first = chosen.map(({ openedOn }) => openedOn).sort().at(-1);
  /** Without the other side, and with one register at most. */
  const places = (other: string | null) => [
    ...accounts.filter(({ id, active }) => active && id !== other).map((one) => ({ value: one.id, label: nameOf(one), description: `Balance ${format(one.balance)}`, icon: ACCOUNT_KINDS[one.kind].icon, group: 'Accounts' })),
    ...(isRegister(other) ? [] : registers.map((one) => ({ value: REGISTER + one.sessionId, label: registers.some(({ branch }) => branch !== one.branch) ? `${one.name}, ${one.branch}` : one.name, icon: ACCOUNT_KINDS.cash.icon, group: 'Cash of an open register' }))),
  ];
  const rules = (other: string | null) => ({ validate: (value: string | null) => (!value ? 'Choose an account' : value !== other || 'Choose another account') });
  const accountOf = (value: string | null) => (isRegister(value) ? null : value);
  return (
    <Modal open onClose={onClose} title="New Transfer" size="lg" busy={change.isPending} fullScreenOnMobile>
      <Form
        form={form}
        onSubmit={async ({ amount, date, note }) => {
          const request = { kind, date: drawer ? today : date ?? '', amount: amount ?? 0, fromId: accountOf(from), toId: accountOf(to), sessionId: drawer?.slice(REGISTER.length) ?? null, note: note.trim() };
          await change.mutateAsync(() => moneyTransfersService.add(request, requestId));
          toast.success(`${format(request.amount)} is moved.`);
          onClose();
        }}
      >
        <FormField control={control} name="kind" render={(field) => <RadioGroup {...field} label="What Happens" direction="horizontal" variant="segmented" options={CHOICES} helperText={HINTS[kind]} />} />
        <FormGrid>
          {kind !== 'owner_in' && <FormField control={control} name="fromId" rules={rules(to)} render={(field) => <Dropdown {...field} label="From" placeholder="Choose an account" options={places(to)} required {...(isRegister(from) && { helperText: 'Take this cash out of the register now.' })} />} />}
          {kind !== 'owner_out' && <FormField control={control} name="toId" rules={rules(from)} render={(field) => <Dropdown {...field} label="To" placeholder="Choose an account" options={places(from)} required {...(isRegister(to) && { helperText: 'Put this cash into the register now.' })} />} />}
          <FormField control={control} name="amount" rules={{ validate: (value) => Boolean(value) || 'Enter the amount' }} render={(field) => <CurrencyInput {...field} label="Amount" placeholder="0.00" currency={currency} min={0} hideStepper required />} />
          {!drawer && <FormField control={control} name="date" rules={{ required: 'Choose a date' }} render={(field) => <DatePicker {...field} label="Date" max={today} {...(first && { min: first })} required />} />}
        </FormGrid>
        <FormField control={control} name="note" render={(field) => <Textarea {...field} label="Description" placeholder={NOTES[kind]} maxLength={500} rows={2} optionalText="optional" />} />
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
