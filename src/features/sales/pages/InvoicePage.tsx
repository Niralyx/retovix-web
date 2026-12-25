import { ChevronLeft, Printer } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { getErrorMessage } from '@/services/api-error';
import { PrintedReceipt, Receipt } from '../components/Receipt';
import { useSale } from '../hooks/useSales';

/** One bill, as the customer got it. */
export function InvoicePage() {
  const { saleId = '' } = useParams();
  const sale = useSale(saleId);
  const title = sale.data?.number ?? 'Invoice';
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${title} · ${appConfig.name}`}</title>
      <header className="flex items-center gap-2 border-b border-line px-4 py-3 md:px-6">
        <Link to={ROUTES.invoices} aria-label="Back to invoices" className="-ms-2 grid size-8 place-items-center rounded-md hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus"><ChevronLeft aria-hidden className="size-5" /></Link>
        <h1 className="text-lg font-medium">{title}</h1>
        {sale.data && <Button variant="outline" leftIcon={Printer} className="ms-auto" onClick={() => window.print()}>Print</Button>}
      </header>
      <AsyncView data={sale.data} isLoading={sale.isLoading} error={sale.error && getErrorMessage(sale.error)} onRetry={() => void sale.refetch()}>
        {(ready) => (
          <div className="flex flex-1 justify-center bg-page p-4 md:p-6">
            <Receipt sale={ready} className="h-fit w-88 rounded-md border border-line p-5" />
            <PrintedReceipt sale={ready} />
          </div>
        )}
      </AsyncView>
    </div>
  );
}
