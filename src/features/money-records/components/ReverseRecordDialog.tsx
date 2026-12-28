import { ReverseDialog } from '@/components/shared/reverse';
import { useMoney } from '@/features/onboarding';
import { useRecordKind } from '../hooks/useRecordKind';
import { useChangeRecords } from '../hooks/useRecords';
import type { MoneyRecord } from '../services/money-records.service';

/** For an approved one that was a mistake. */
export function ReverseRecordDialog({ record: { id, number, amount, account, register }, onClose }: { record: MoneyRecord; onClose: () => void }) {
  const { one, service, reversed, moveBack } = useRecordKind();
  const { format } = useMoney();
  const change = useChangeRecords();
  return (
    <ReverseDialog number={number} noun={one} onReverse={(reason) => change.mutateAsync(() => service.reverse(id, reason))} onClose={onClose}>
      {reversed(format(amount), account)} It stays in the list, marked as reversed.{register && ` ${moveBack(register, format(amount))}`}
    </ReverseDialog>
  );
}
