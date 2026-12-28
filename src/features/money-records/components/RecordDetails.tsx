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
import type { RecordAction } from '../hooks/useRecordActions';
import { useRecordKind } from '../hooks/useRecordKind';
import { useRecord } from '../hooks/useRecords';
import type { MoneyRecord } from '../services/money-records.service';
import { accountOf, STATUSES } from '../utils/record-text';

export function RecordDetails({ recordId, actionsOf, onClose }: { recordId: string; actionsOf: (record: MoneyRecord) => RecordAction[]; onClose: () => void }) {
  const { one, many, day, account, registerDone } = useRecordKind();
  const found = useRecord(recordId);
  const { format } = useMoney();
  const { data } = found;
  return (
    <DetailsPane
      noun={one.toLowerCase()} list={many} onClose={onClose}
      actions={data && actionsOf(data).map(({ label, icon, danger, onSelect }) => <Button key={label} variant={label === 'Approve' ? 'primary' : 'outline'} size="sm" leftIcon={icon} className={cn(danger && 'text-danger')} onClick={onSelect}>{label}</Button>)}
    >
      <title>{`${data?.number ?? one} · ${appConfig.name}`}</title>
      <AsyncView data={data} isLoading={found.isLoading} error={found.error && getErrorMessage(found.error)} onRetry={() => void found.refetch()}>
        {(record) => {
          const { number, name, status, amount, note, category, date, branch, createdBy, createdAt, approvedBy, approvedAt, reversal, stock } = record;
          return (
            <div className="flex flex-col gap-5 p-4 lg:p-6">
              <div>
                <p className="flex flex-wrap items-center gap-2 text-sm text-muted">{number}<Badge size="sm" variant={STATUSES[status].variant}>{STATUSES[status].label}</Badge></p>
                <h2 className="mt-1 text-lg font-semibold break-words">{name}</h2>
                <p className={cn('text-2xl font-semibold tabular-nums', status === 'reversed' && 'text-muted line-through')}>{format(amount)}</p>
              </div>
              {note && <p className="text-sm break-words whitespace-pre-line">{note}</p>}
              <Facts facts={[['Category', category], [day.replace('On', 'on'), formatDay(date)], [account.replace(/ (.)/, (word) => word.toLowerCase()), accountOf(record)], ['Store', branch]]} />
              <Facts
                facts={[
                  ['Added', `${formatMoment(createdAt)}, ${createdBy}`], ['Approved', approvedAt && `${formatMoment(approvedAt)}, ${approvedBy}`],
                  ['Reversed', reversal && `${formatMoment(reversal.at)}, ${reversal.by}`], ['Reason', reversal?.reason],
                ]}
              />
              {status === 'pending' && <p className="text-sm text-muted">{record.register ? `${registerDone(record.register)} ` : ''}It counts in the accounts after its approval.</p>}
              {stock && <p className="text-sm text-muted">Goods to sell become a cost when they are sold.</p>}
            </div>
          );
        }}
      </AsyncView>
    </DetailsPane>
  );
}
