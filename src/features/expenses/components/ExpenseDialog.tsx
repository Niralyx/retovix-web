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
import { useChangeExpenses } from '../hooks/useExpenses';
import { expensesService, type Expense, type ExpenseOptions } from '../services/expenses.service';

interface ExpenseDialogProps {
  /** Null: a new one. */
  expense: Expense | null;
  options: ExpenseOptions;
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

export function ExpenseDialog({ expense, options: { today, stores, categories, accounts, registers }, onClose }: ExpenseDialogProps) {
  const change = useChangeExpenses();
  const { currency, format } = useMoney();
  const approves = usePermission().can('expense.approve');
  /** Saving again after a lost answer does not save it twice. */
  const [requestId] = useState(() => crypto.randomUUID());
  const form = useForm<Values>({
    defaultValues: expense ? { name: expense.name, categoryId: expense.categoryId, amount: expense.amount, accountId: expense.accountId, date: expense.date, branchId: expense.branchId, note: expense.note }
      : { name: '', categoryId: null, amount: null, accountId: null, date: today, branchId: stores.length === 1 ? stores[0]?.id ?? null : null, note: '' },
  });
  const { control } = form;
  const [source, categoryId] = useWatch({ control, name: ['accountId', 'categoryId'] });
  /** The cash has left the drawer, so only the words can change. */
  const paid = Boolean(expense?.sessionId);
  const register = registers.find(({ sessionId }) => source === REGISTER + sessionId);
  const account = accounts.find(({ id }) => id === source);
  const sources = [
    ...accounts.map((one) => ({ value: one.id, label: nameOf(one), icon: ACCOUNT_KINDS[one.kind].icon, group: 'Accounts' })),
    ...(expense && !accounts.some(({ id }) => id === expense.accountId) ? [{ value: expense.accountId, label: expense.account, group: 'Accounts' }] : []),
    ...(expense ? [] : registers.map((one) => ({ value: REGISTER + one.sessionId, label: stores.length > 1 ? `${one.name}, ${one.branch}` : one.name, icon: ACCOUNT_KINDS.cash.icon, group: 'Cash of an open register' }))),
  ];
  return (
    <Modal open onClose={onClose} title={expense ? `Edit ${expense.number}` : 'New Expense'} size="lg" busy={change.isPending} fullScreenOnMobile>
      <Form
        form={form}
        onSubmit={async (values) => {
          const request = {
            name: values.name.trim(), categoryId: values.categoryId ?? '', amount: values.amount ?? 0, note: values.note.trim(), date: register ? today : values.date ?? '', branchId: register?.branchId ?? values.branchId ?? '',
            accountId: register ? null : values.accountId, sessionId: register?.sessionId ?? expense?.sessionId ?? null,
          };
          await change.mutateAsync(() => (expense ? expensesService.update(expense.id, request) : expensesService.add(request, requestId)));
          toast.success(expense || approves ? `${request.name} is saved.` : `${request.name} is saved and waits for approval.`);
          onClose();
        }}
      >
        <FormGrid>
          <FormField control={control} name="name" rules={required('Enter the name')} render={(field) => <Input {...field} label="Name" placeholder="e.g. Shop rent December" maxLength={100} required />} />
          <FormField
            control={control} name="categoryId" rules={required('Choose a category')}
            render={(field) => (
              <Dropdown
                {...field} label="Category" placeholder="Choose a category" options={categories.filter(({ id, active }) => active || id === expense?.categoryId).map(({ id, name }) => ({ value: id, label: name }))} searchable required
                {...(categories.find(({ id }) => id === categoryId)?.stock && { helperText: 'Goods to sell. They become a cost when they are sold.' })}
              />
            )}
          />
          {!paid && (
            <>
              <FormField control={control} name="amount" rules={{ validate: (value) => Boolean(value) || 'Enter the amount' }} render={(field) => <CurrencyInput {...field} label="Amount" placeholder="0.00" currency={currency} min={0} hideStepper required />} />
              <FormField control={control} name="accountId" rules={required('Choose what it was paid from')} render={(field) => <Dropdown {...field} label="Paid From" placeholder="Choose an account" options={sources} required {...(register && { helperText: 'This cash is taken out of the register now.' })} />} />
            </>
          )}
          {!paid && !register && (
            <>
              <FormField control={control} name="date" rules={required('Choose a date')} render={(field) => <DatePicker {...field} label="Paid On" max={today} {...(account && { min: account.openedOn })} required />} />
              {stores.length > 1 && <FormField control={control} name="branchId" rules={required('Select a store')} render={(field) => <Dropdown {...field} label="Store" placeholder="Select a store" options={stores.map(({ id, name }) => ({ value: id, label: name }))} required />} />}
            </>
          )}
        </FormGrid>
        {expense && paid && <p className="text-sm text-muted">{expense.register} paid {format(expense.amount)} on {formatDay(expense.date)}. If the amount is wrong, delete this expense and add it again.</p>}
        <FormField control={control} name="note" render={(field) => <Textarea {...field} label="Description" placeholder="e.g. Paid to the owner of the building" maxLength={500} rows={2} optionalText="optional" />} />
        {!expense && !approves && <p className="text-sm text-muted">The owner or accountant must approve it. Until then you can change it.</p>}
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
