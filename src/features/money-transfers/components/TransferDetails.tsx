import { Undo2 } from 'lucide-react';
import { DetailsPane, Facts } from '@/components/layout/split';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { useMoney } from '@/features/onboarding';
import { formatDay } from '@/features/organization/utils/format';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { useTransfer } from '../hooks/useTransfers';
import type { Transfer } from '../services/money-transfers.service';
import { KINDS, placeOf } from '../utils/transfer-text';

export function TransferDetails({ transferId, onReverse, onClose }: { transferId: string; onReverse: (transfer: Transfer) => void; onClose: () => void }) {
  const found = useTransfer(transferId);
  const { format } = useMoney();
  const { data } = found;
  return (
    <DetailsPane noun="transfer" list="Money Transfer" onClose={onClose} actions={data && !data.reversal && <Button variant="outline" size="sm" leftIcon={Undo2} onClick={() => onReverse(data)}>Reverse</Button>}>
      <title>{`${data?.number ?? 'Transfer'} · ${appConfig.name}`}</title>
      <AsyncView data={data} isLoading={found.isLoading} error={found.error && getErrorMessage(found.error)} onRetry={() => void found.refetch()}>
        {(transfer) => {
          const { number, kind, date, amount, note, createdAt, createdBy, reversal } = transfer;
          return (
            <div className="flex flex-col gap-5 p-4 lg:p-6">
              <div>
                <p className="flex flex-wrap items-center gap-2 text-sm text-muted">{number}{reversal && <Badge size="sm">Reversed</Badge>}</p>
                <h2 className="mt-1 text-lg font-semibold break-words">{KINDS[kind]}</h2>
                <p className={cn('text-2xl font-semibold tabular-nums', reversal && 'text-muted line-through')}>{format(amount)}</p>
              </div>
              {note && <p className="text-sm break-words whitespace-pre-line">{note}</p>}
              <Facts facts={[['From', placeOf(transfer, 'from')], ['To', placeOf(transfer, 'to')], ['Date', formatDay(date)]]} />
              <Facts facts={[['Added', `${formatMoment(createdAt)}, ${createdBy}`], ['Reversed', reversal && `${formatMoment(reversal.at)}, ${reversal.by}`], ['Reason', reversal?.reason]]} />
            </div>
          );
        }}
      </AsyncView>
    </DetailsPane>
  );
}
