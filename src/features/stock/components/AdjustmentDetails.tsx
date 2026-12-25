import { Undo2 } from 'lucide-react';
import { DetailsPane, Facts } from '@/components/layout/split';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView } from '@/components/shared/states';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { getErrorMessage } from '@/services/api-error';
import { formatIso, formatMoment } from '@/utils/date';
import { reasonOf } from '../data/reasons';
import { useAdjustment, useChangeStock } from '../hooks/useStock';
import { stockService, type Adjustment } from '../services/stock.service';

/** One adjustment. It cannot be edited, only undone, so that the history of the stock stays true. */
export function AdjustmentDetails({ adjustmentId, onClose }: { adjustmentId: string; onClose: () => void }) {
  const canManage = usePermission().can('stock.manage');
  const adjustment = useAdjustment(adjustmentId);
  const change = useChangeStock();
  const confirm = useConfirm();
  const title = adjustment.data?.number ?? 'Stock Adjustment';
  const undo = () => void confirm({
    title: `Undo ${title}?`, message: 'The stock goes back to what it was before. The adjustment stays in the list, marked as undone.', confirmLabel: 'Undo adjustment', variant: 'danger',
    onConfirm: async () => {
      try {
        await change.mutateAsync(() => stockService.reverse(adjustmentId));
      } catch (error) {
        throw new Error(getErrorMessage(error), { cause: error });
      }
    },
  });
  return (
    <DetailsPane
      noun="adjustment" list="Adjustments" onClose={onClose}
      actions={canManage && adjustment.data && !adjustment.data.reversed && <Button variant="outline" size="sm" leftIcon={Undo2} className="text-danger" onClick={undo}>Undo</Button>}
    >
      <title>{`${title} · ${appConfig.name}`}</title>
      <AsyncView data={adjustment.data} isLoading={adjustment.isLoading} error={adjustment.error && getErrorMessage(adjustment.error)} onRetry={() => void adjustment.refetch()}>
        {(data) => <Content adjustment={data} />}
      </AsyncView>
    </DetailsPane>
  );
}

function Content({ adjustment: { number, date, branch, reason, reference, note, createdBy, createdAt, lines, value, reversal } }: { adjustment: Adjustment }) {
  const money = useMoney();
  return (
    <div className="flex flex-col gap-5 px-4 pt-3 pb-10 text-sm lg:px-6">
      <div>
        <h2 className="text-xl font-semibold">{number}</h2>
        <p className="mt-0.5 text-muted">{reasonOf(reason)?.label}, {formatIso(date, 'en-GB', { dateStyle: 'medium' })}</p>
      </div>
      {reversal && <Alert title="This adjustment was undone">{formatMoment(reversal.at)}, {reversal.by}. The stock was put back.</Alert>}
      <section aria-label="Adjusted items">
        <ul className="divide-y divide-line border-y border-line">
          {lines.map((line) => (
            <li key={line.variantId} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0"><p className="font-medium break-words">{line.name}</p><p className="text-xs break-words text-muted">{line.before} before, {line.after} after{line.sku && ` · SKU ${line.sku}`}</p></div>
              <div className="shrink-0 text-end tabular-nums"><p className="font-medium">{line.change > 0 && '+'}{line.change} {line.unit}</p><p className="text-xs text-muted">{money.format(line.value)}</p></div>
            </li>
          ))}
        </ul>
        <p className="flex justify-between gap-4 pt-3 text-base font-semibold tabular-nums"><span>Stock value</span><span>{money.format(value)}</span></p>
      </section>
      <Facts facts={[['Store', branch], ['Reference number', reference], ['Description', note], ['Created by', createdBy], ['Created', formatMoment(createdAt)]]} />
    </div>
  );
}
