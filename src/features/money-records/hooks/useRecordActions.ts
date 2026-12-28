import { Check, Pencil, Trash2, Undo2, type LucideIcon } from 'lucide-react';
import { useConfirm } from '@/components/shared/confirm';
import { toast } from '@/components/ui/toast';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { getErrorMessage } from '@/services/api-error';
import type { MoneyRecord } from '../services/money-records.service';
import { accountOf } from '../utils/record-text';
import { useRecordKind } from './useRecordKind';
import { useChangeRecords } from './useRecords';

export interface RecordAction {
  label: string;
  icon: LucideIcon;
  danger?: boolean;
  onSelect: () => void;
}
interface Dialogs {
  edit: (record: MoneyRecord) => void;
  reverse: (record: MoneyRecord) => void;
  onDeleted: (record: MoneyRecord) => void;
}

/** What can be done with one now, for its row and its details. */
export function useRecordActions({ edit, reverse, onDeleted }: Dialogs) {
  const { id, service, into, moveBack } = useRecordKind();
  const approves = usePermission().can(`${id}.approve`);
  const confirm = useConfirm();
  const { format } = useMoney();
  const change = useChangeRecords();
  const run = async (action: () => Promise<unknown>) => {
    try {
      await change.mutateAsync(action);
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error });
    }
  };
  const approve = (record: MoneyRecord) => void confirm({
    title: `Approve ${record.number}?`, message: `${record.name}: ${format(record.amount)} ${into} ${accountOf(record)}. After that it cannot be changed.`, confirmLabel: 'Approve',
    onConfirm: async () => { await run(() => service.approve(record.id)); toast.success(`${record.number} is approved.`); },
  });
  const remove = (record: MoneyRecord) => void confirm({
    title: `Delete ${record.number}?`, message: record.register ? moveBack(record.register, format(record.amount)) : `${record.name}, ${format(record.amount)}`, confirmLabel: 'Delete', variant: 'danger',
    onConfirm: async () => { await run(() => service.remove(record.id)); toast.success(`${record.number} is deleted.`); onDeleted(record); },
  });
  return (record: MoneyRecord): RecordAction[] => {
    if (record.status === 'pending') {
      return [
        ...(approves ? [{ label: 'Approve', icon: Check, onSelect: () => approve(record) }] : []),
        { label: 'Edit', icon: Pencil, onSelect: () => edit(record) },
        { label: 'Delete', icon: Trash2, danger: true, onSelect: () => remove(record) },
      ];
    }
    return record.status === 'approved' && approves ? [{ label: 'Reverse', icon: Undo2, onSelect: () => reverse(record) }] : [];
  };
}
