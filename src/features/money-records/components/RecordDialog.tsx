import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Form, FormActions, FormField, FormGrid } from '@/components/form';
import { CurrencyInput, DatePicker, Dropdown, Input, Textarea } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { ACCOUNT_KINDS, nameOf } from '@/features/accounts/components/account-kinds';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { formatDay } from '@/features/organization/utils/format';
import { useChangeRecords } from '../hooks/useRecords';
import { useRecordKind } from '../hooks/useRecordKind';
import type { MoneyRecord, RecordOptions } from '../services/money-records.service';

interface RecordDialogProps {
  /** Null: a new one. */
  record: MoneyRecord | null;
  options: RecordOptions;
  onClose: () => void;
}
interface Values {
  name: string;
  categoryId: string | null;
  amount: number | null;
  /** An account, or a register: see REGISTER. */
  accountId: string | null;
  date: string | null;
  branchId: string | null;
  note: string;
}
/** Before the id of an open register in the list of accounts. */
const REGISTER = 'register:';
const required = (message: string) => ({ validate: (value: string | null) => Boolean(value?.trim()) || message });

export function RecordDialog({ record, options: { today, stores, categories, accounts, registers }, onClose }: RecordDialogProps) {
  const kind = useRecordKind();
  const change = useChangeRecords();
  const { currency, format } = useMoney();
  const approves = usePermission().can(`${kind.id}.approve`);
  /** Saving again after a lost answer does not save it twice. */
  const [requestId] = useState(() => crypto.randomUUID());
  const form = useForm<Values>({
    defaultValues: record ? { name: record.name, categoryId: record.categoryId, amount: record.amount, accountId: record.accountId, date: record.date, branchId: record.branchId, note: record.note }
      : { name: '', categoryId: null, amount: null, accountId: null, date: today, branchId: stores.length === 1 ? stores[0]?.id ?? null : null, note: '' },
  });
  const { control } = form;
  const [source, categoryId] = useWatch({ control, name: ['accountId', 'categoryId'] });
  /** The cash has left the drawer, so only the words can change. */
  const paid = Boolean(record?.sessionId);
  const register = registers.find(({ sessionId }) => source === REGISTER + sessionId);
  const account = accounts.find(({ id }) => id === source);
  const category = categories.find(({ id }) => id === categoryId);
  const sources = [
    ...accounts.map((one) => ({ value: one.id, label: nameOf(one), icon: ACCOUNT_KINDS[one.kind].icon, group: 'Accounts' })),
    ...(record && !accounts.some(({ id }) => id === record.accountId) ? [{ value: record.accountId, label: record.account, group: 'Accounts' }] : []),
    ...(record ? [] : registers.map((one) => ({ value: REGISTER + one.sessionId, label: stores.length > 1 ? `${one.name}, ${one.branch}` : one.name, icon: ACCOUNT_KINDS.cash.icon, group: 'Cash of an open register' }))),
  ];
  return (
    <Modal open onClose={onClose} title={record ? `Edit ${record.number}` : `New ${kind.one}`} size="lg" busy={change.isPending} fullScreenOnMobile>
      <Form
        form={form}
        onSubmit={async (values) => {
          const request = {
            name: values.name.trim(), categoryId: values.categoryId ?? '', amount: values.amount ?? 0, note: values.note.trim(), date: register ? today : values.date ?? '', branchId: register?.branchId ?? values.branchId ?? '',
            accountId: register ? null : values.accountId, sessionId: register?.sessionId ?? record?.sessionId ?? null,
          };
          await change.mutateAsync(() => (record ? kind.service.update(record.id, request) : kind.service.add(request, requestId)));
          toast.success(record || approves ? `${request.name} is saved.` : `${request.name} is saved and waits for approval.`);
          onClose();
        }}
      >
        <FormGrid>
          <FormField control={control} name="name" rules={required('Enter the name')} render={(field) => <Input {...field} label="Name" placeholder={kind.examples.name} maxLength={100} required />} />
          <FormField
            control={control} name="categoryId" rules={required('Choose a category')}
            render={(field) => (
              <Dropdown
                {...field} label="Category" placeholder="Choose a category" options={categories.filter(({ id, active }) => active || id === record?.categoryId).map(({ id, name }) => ({ value: id, label: name }))} searchable required
                {...(category?.stock ? { helperText: 'Goods to sell. They become a cost when they are sold.' } : category?.tax && { helperText: 'GST that you got with your bills. Paying it is not a cost.' })}
              />
            )}
          />
          {!paid && (
            <>
              <FormField control={control} name="amount" rules={{ validate: (value) => Boolean(value) || 'Enter the amount' }} render={(field) => <CurrencyInput {...field} label="Amount" placeholder="0.00" currency={currency} min={0} hideStepper required />} />
              <FormField control={control} name="accountId" rules={required(kind.chooseAccount)} render={(field) => <Dropdown {...field} label={kind.account} placeholder="Choose an account" options={sources} required {...(register && { helperText: kind.registerNow })} />} />
            </>
          )}
          {!paid && !register && (
            <>
              <FormField control={control} name="date" rules={required('Choose a date')} render={(field) => <DatePicker {...field} label={kind.day} max={today} {...(account && { min: account.openedOn })} required />} />
              {stores.length > 1 && <FormField control={control} name="branchId" rules={required('Select a store')} render={(field) => <Dropdown {...field} label="Store" placeholder="Select a store" options={stores.map(({ id, name }) => ({ value: id, label: name }))} required />} />}
            </>
          )}
        </FormGrid>
        {record && paid && <p className="text-sm text-muted">{format(record.amount)} on {formatDay(record.date)}. {kind.registerDone(record.register)} If the amount is wrong, delete this and add it again.</p>}
        <FormField control={control} name="note" render={(field) => <Textarea {...field} label="Description" placeholder={kind.examples.note} maxLength={500} rows={2} optionalText="optional" />} />
        {!record && !approves && <p className="text-sm text-muted">The owner or accountant must approve it. Until then you can change it.</p>}
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
