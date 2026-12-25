import { ChevronLeft, Printer } from 'lucide-react';
import { generatePath, Link, useParams } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { getErrorMessage } from '@/services/api-error';
import { CreditNote, Printed } from '../components/Receipt';
import { useSaleReturn } from '../hooks/useSales';

/** One credit note, as the customer got it. */
export function ReturnPage() {
  const { returnId = '' } = useParams();
  const found = useSaleReturn(returnId);
  const { data } = found;
  const title = data?.number ?? 'Return';
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${title} · ${appConfig.name}`}</title>
      <header className="flex items-center gap-2 border-b border-line px-4 py-3 md:px-6">
        <Link to={ROUTES.returns} aria-label="Back to returns" className="-ms-2 grid size-8 place-items-center rounded-md hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus"><ChevronLeft aria-hidden className="size-5" /></Link>
        <h1 className="text-lg font-medium">{title}</h1>
        {data && <Button variant="outline" leftIcon={Printer} className="ms-auto" onClick={() => window.print()}>Print</Button>}
      </header>
      <AsyncView data={data} isLoading={found.isLoading} error={found.error && getErrorMessage(found.error)} onRetry={() => void found.refetch()}>
        {(ready) => (
          <div className="flex flex-1 flex-col items-center gap-3 bg-page p-4 md:p-6">
            <CreditNote note={ready} className="h-fit w-88 rounded-md border border-line p-5" />
            <Link to={generatePath(ROUTES.invoice, { saleId: ready.saleId })} className="rounded-md text-sm text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">Open the bill {ready.saleNumber}</Link>
            <Printed><CreditNote note={ready} /></Printed>
          </div>
        )}
      </AsyncView>
    </div>
  );
}
