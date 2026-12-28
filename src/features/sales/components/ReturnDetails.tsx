import { Printer, ReceiptText } from 'lucide-react';
import { generatePath, useNavigate } from 'react-router-dom';
import { DetailsPane } from '@/components/layout/split';
import { Printed } from '@/components/shared/receipt';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { getErrorMessage } from '@/services/api-error';
import { useSaleReturn } from '../hooks/useSales';
import { CreditNote } from './Receipt';

/** One credit note, as the customer got it. */
export function ReturnDetails({ returnId, onClose }: { returnId: string; onClose: () => void }) {
  const navigate = useNavigate();
  const found = useSaleReturn(returnId);
  const { data } = found;
  return (
    <DetailsPane
      noun="return" list="Returns" onClose={onClose} counter
      actions={data && (
        <>
          <Button variant="outline" size="sm" leftIcon={Printer} onClick={() => window.print()}>Print</Button>
          <Button variant="outline" size="sm" leftIcon={ReceiptText} aria-label={`Open Bill ${data.saleNumber}`} onClick={() => void navigate(generatePath(ROUTES.invoice, { saleId: data.saleId }))}>Open Bill</Button>
        </>
      )}
    >
      <title>{`${data?.number ?? 'Return'} · ${appConfig.name}`}</title>
      <AsyncView data={data} isLoading={found.isLoading} error={found.error && getErrorMessage(found.error)} onRetry={() => void found.refetch()}>
        {(ready) => (
          <div className="mx-auto w-full max-w-md p-4 lg:p-6">
            <div className="receipt-edge bg-surface"><CreditNote note={ready} className="w-full px-5 pt-5 pb-6 text-sm" /></div>
            <Printed><CreditNote note={ready} /></Printed>
          </div>
        )}
      </AsyncView>
    </DetailsPane>
  );
}
