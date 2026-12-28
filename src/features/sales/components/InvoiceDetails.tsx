import { Ban, Printer, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { generatePath, Link, useNavigate } from 'react-router-dom';
import { DetailsPane } from '@/components/layout/split';
import { Printed } from '@/components/shared/receipt';
import { AsyncView } from '@/components/shared/states';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { useSale } from '../hooks/useSales';
import { CancelSaleDialog } from './CancelSaleDialog';
import { Receipt } from './Receipt';

/** One bill, as the customer got it. */
export function InvoiceDetails({ saleId, onClose }: { saleId: string; onClose: () => void }) {
  const { can } = usePermission();
  const [cancelling, setCancelling] = useState(false);
  const navigate = useNavigate();
  const { format } = useMoney();
  const sale = useSale(saleId);
  const { data } = sale;
  const canReturn = can('sale.return') && !data?.cancelled && data?.lines.some(({ quantity, returned, returnable }) => returnable && quantity > returned);
  return (
    <DetailsPane
      noun="bill" list="Invoices" onClose={onClose} counter
      actions={(
        <>
          {data && <Button variant="outline" size="sm" leftIcon={Printer} onClick={() => window.print()}>Print</Button>}
          {canReturn && <Button variant="outline" size="sm" leftIcon={Undo2} onClick={() => void navigate(generatePath(ROUTES.newReturn, { saleId }))}>Return</Button>}
          {can('sale.cancel') && data?.cancellable && <Button variant="outline" size="sm" leftIcon={Ban} onClick={() => setCancelling(true)}>Cancel Bill</Button>}
        </>
      )}
    >
      <title>{`${data?.number ?? 'Invoice'} · ${appConfig.name}`}</title>
      <AsyncView data={data} isLoading={sale.isLoading} error={sale.error && getErrorMessage(sale.error)} onRetry={() => void sale.refetch()}>
        {(ready) => (
          <div className="mx-auto flex w-full max-w-md flex-col gap-4 p-4 lg:p-6">
            {ready.cancelled && <Alert variant="warning" title="This bill is cancelled">{formatMoment(ready.cancelled.at)}, {ready.cancelled.by}: {ready.cancelled.reason}</Alert>}
            <div className="receipt-edge bg-surface"><Receipt sale={ready} className="w-full px-5 pt-5 pb-6 text-sm" /></div>
            {ready.returns.length > 0 && (
              <section className="rounded-md bg-surface p-4 text-sm">
                <h2 className="font-semibold">Returned from this bill</h2>
                <ul className="mt-2 flex flex-col gap-2">
                  {ready.returns.map(({ id, number, returnedAt, total }) => (
                    <li key={id} className="flex justify-between gap-3">
                      <span><Link to={generatePath(ROUTES.return, { returnId: id })} className="rounded-md text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">{number}</Link><span className="block text-xs text-muted">{formatMoment(returnedAt)}</span></span>
                      <span className="font-medium tabular-nums">-{format(total)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <Printed><Receipt sale={ready} /></Printed>
            {cancelling && <CancelSaleDialog sale={ready} onClose={() => setCancelling(false)} />}
          </div>
        )}
      </AsyncView>
    </DetailsPane>
  );
}
