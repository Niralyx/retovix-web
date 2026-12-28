import { Check, Pencil, Trash2, Undo2, type LucideIcon } from 'lucide-react';
import { useConfirm } from '@/components/shared/confirm';
import { toast } from '@/components/ui/toast';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { getErrorMessage } from '@/services/api-error';
import { expensesService, type Expense } from '../services/expenses.service';
import { paidFrom } from '../utils/expense-text';
import { useChangeExpenses } from './useExpenses';

export interface ExpenseAction {
  label: string;
  icon: LucideIcon;
  danger?: boolean;
  onSelect: () => void;
}
interface Dialogs {
  edit: (expense: Expense) => void;
  reverse: (expense: Expense) => void;
  onDeleted: (expense: Expense) => void;
}

/** What can be done with an expense now, for its row and its details. */
export function useExpenseActions({ edit, reverse, onDeleted }: Dialogs) {
  const approves = usePermission().can('expense.approve');
  const confirm = useConfirm();
  const { format } = useMoney();
  const change = useChangeExpenses();
  const run = async (action: () => Promise<unknown>) => {
    try {
      await change.mutateAsync(action);
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error });
    }
  };
  const approve = (expense: Expense) => void confirm({
    title: `Approve ${expense.number}?`, message: `${expense.name}: ${format(expense.amount)} from ${paidFrom(expense)}. After that it cannot be changed.`, confirmLabel: 'Approve',
    onConfirm: async () => { await run(() => expensesService.approve(expense.id)); toast.success(`${expense.number} is approved.`); },
  });
  const remove = (expense: Expense) => void confirm({
    title: `Delete ${expense.number}?`, message: expense.register ? `If ${expense.register} is still open, put ${format(expense.amount)} back into its drawer.` : `${expense.name}, ${format(expense.amount)}`, confirmLabel: 'Delete', variant: 'danger',
    onConfirm: async () => { await run(() => expensesService.remove(expense.id)); toast.success(`${expense.number} is deleted.`); onDeleted(expense); },
  });
  return (expense: Expense): ExpenseAction[] => {
    if (expense.status === 'pending') {
      return [
        ...(approves ? [{ label: 'Approve', icon: Check, onSelect: () => approve(expense) }] : []),
        { label: 'Edit', icon: Pencil, onSelect: () => edit(expense) },
        { label: 'Delete', icon: Trash2, danger: true, onSelect: () => remove(expense) },
      ];
    }
    return expense.status === 'approved' && approves ? [{ label: 'Reverse', icon: Undo2, onSelect: () => reverse(expense) }] : [];
  };
}
