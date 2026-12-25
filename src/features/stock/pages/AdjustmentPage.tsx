import { ChevronLeft, Undo2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView } from '@/components/shared/states';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { useOnboardingWizard } from '@/features/onboarding';
import { getErrorMessage } from '@/services/api-error';
import { formatIso } from '@/utils/date';
import { reasonOf } from '../data/reasons';
import { useAdjustment, useChangeStock } from '../hooks/useStock';
import { stockService, type Adjustment } from '../services/stock.service';

const moment = (iso: string) => new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** One adjustment. It cannot be edited, only undone, so that the history of the stock stays true. */
export function AdjustmentPage() {
  const { adjustmentId = '' } = useParams();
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
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${title} · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 md:px-6">
        <Link to={ROUTES.adjustments} aria-label="Back to stock adjustments" className="-ms-2 grid size-8 place-items-center rounded-md hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus"><ChevronLeft aria-hidden className="size-5" /></Link>
        <h1 className="text-lg font-medium">{title}</h1>
        {adjustment.data && !adjustment.data.reversed && <Button variant="outline" leftIcon={Undo2} className="ms-auto text-danger" onClick={undo}>Undo</Button>}
      </header>
      <AsyncView data={adjustment.data} isLoading={adjustment.isLoading} error={adjustment.error && getErrorMessage(adjustment.error)} onRetry={() => void adjustment.refetch()}>
        {(data) => <Details adjustment={data} />}
      </AsyncView>
    </div>
  );
}

function Details({ adjustment: { date, branch, reason, reference, note, createdBy, createdAt, lines, value, reversal } }: { adjustment: Adjustment }) {
  const money = new Intl.NumberFormat(appConfig.locale, { style: 'currency', currency: useOnboardingWizard().data?.currencyTax.currency || appConfig.currency });
  const facts = [['Date', formatIso(date, 'en-GB', { dateStyle: 'medium' })], ['Reason', reasonOf(reason)?.label], ['Store', branch], ['Reference number', reference], ['Created by', `${createdBy}, ${moment(createdAt)}`], ['Description', note]];
  return (
    <div className="flex flex-col gap-6 px-4 py-6 text-sm md:px-6">
      {reversal && <Alert title="This adjustment was undone">{moment(reversal.at)}, {reversal.by}. The stock was put back.</Alert>}
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {facts.filter(([, text]) => text).map(([label, text]) => <div key={label}><dt className="text-muted">{label}</dt><dd className="mt-0.5 break-words">{text}</dd></div>)}
      </dl>
      <div className="relative scrollbar-slim overflow-x-auto rounded-md border border-line">
        <table className="w-full min-w-lg">
          <caption className="sr-only">Adjusted items</caption>
          <thead className="bg-page text-xs text-muted uppercase">
            <tr><th scope="col" className={cell}>Item</th><th scope="col" className={amount}>Before</th><th scope="col" className={amount}>Change</th><th scope="col" className={amount}>After</th><th scope="col" className={amount}>Stock value</th></tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.variantId} className="border-t border-line">
                <td className={cell}><p className="font-medium break-words">{line.name}</p>{line.sku && <p className="text-xs break-all text-muted">SKU: {line.sku}</p>}</td>
                <td className={amount}>{line.before}</td><td className={`${amount} font-medium`}>{line.change > 0 && '+'}{line.change} {line.unit}</td><td className={amount}>{line.after}</td><td className={amount}>{money.format(line.value)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr className="border-t border-line font-medium"><th scope="row" colSpan={4} className={amount}>Total</th><td className={amount}>{money.format(value)}</td></tr></tfoot>
        </table>
      </div>
    </div>
  );
}
