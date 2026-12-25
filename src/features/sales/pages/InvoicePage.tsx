import { Ban, ChevronLeft, Printer, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { generatePath, Link, useNavigate, useParams } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { useMoney } from '@/features/onboarding';
import { usePermission } from '@/features/auth';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { CancelSaleDialog } from '../components/CancelSaleDialog';
import { Printed, Receipt } from '../components/Receipt';
import { useSale } from '../hooks/useSales';

/** One bill, as the customer got it. */
export function InvoicePage() {
  const { saleId = '' } = useParams();
  const { can } = usePermission();
  const [cancelling, setCancelling] = useState(false);
  const navigate = useNavigate();
  const { format } = useMoney();
  const sale = useSale(saleId);
  const canReturn = can('sale.return') && !sale.data?.cancelled && sale.data?.lines.some(({ quantity, returned, returnable }) => returnable && quantity > returned);
  const title = sale.data?.number ?? 'Invoice';
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${title} · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 md:px-6">
        <Link to={ROUTES.invoices} aria-label="Back to invoices" className="-ms-2 grid size-8 place-items-center rounded-md hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus"><ChevronLeft aria-hidden className="size-5" /></Link>
        <h1 className="text-lg font-medium">{title}</h1>
        <div className="ms-auto flex flex-wrap justify-end gap-2">
          {can('sale.cancel') && sale.data?.cancellable && <Button variant="outline" leftIcon={Ban} onClick={() => setCancelling(true)}>Cancel Bill</Button>}
          {canReturn && <Button variant="outline" leftIcon={Undo2} onClick={() => void navigate(generatePath(ROUTES.newReturn, { saleId }))}>Return</Button>}
          {sale.data && <Button variant="outline" leftIcon={Printer} onClick={() => window.print()}>Print</Button>}
        </div>
      </header>
      <AsyncView data={sale.data} isLoading={sale.isLoading} error={sale.error && getErrorMessage(sale.error)} onRetry={() => void sale.refetch()}>
        {(ready) => (
          <div className="flex flex-1 flex-col items-center gap-4 bg-page p-4 md:p-6">
            {ready.cancelled && <Alert variant="warning" title="This bill is cancelled" className="w-88 max-w-full">{formatMoment(ready.cancelled.at)}, {ready.cancelled.by}: {ready.cancelled.reason}</Alert>}
            <Receipt sale={ready} className="h-fit w-88 rounded-md border border-line p-5" />
            {ready.returns.length > 0 && (
              <section className="w-88 max-w-full rounded-md border border-line bg-surface p-4 text-sm">
                <h2 className="font-medium">Returned from this bill</h2>
                <ul className="mt-2 flex flex-col gap-2">
                  {ready.returns.map(({ id, number, returnedAt, total }) => (
                    <li key={id} className="flex justify-between gap-3">
                      <span><Link to={generatePath(ROUTES.return, { returnId: id })} className="rounded-md text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">{number}</Link><span className="block text-xs text-muted">{formatMoment(returnedAt)}</span></span>
                      <span className="tabular-nums">-{format(total)}</span>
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
    </div>
  );
}
