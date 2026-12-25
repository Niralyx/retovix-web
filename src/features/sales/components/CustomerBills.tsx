import { useState } from 'react';
import { PageNav } from '@/components/shared/pagination';
import { AsyncView } from '@/components/shared/states';
import { getErrorMessage } from '@/services/api-error';
import { useSales } from '../hooks/useSales';
import { BillTable } from './BillTable';

/** What one customer bought, newest first. */
export function CustomerBills({ customerId }: { customerId: string }) {
  const [page, setPage] = useState(1);
  const sales = useSales({ customerId, search: '', page });
  return (
    <AsyncView
      data={sales.data} isLoading={sales.isLoading} error={sales.error && getErrorMessage(sales.error)} onRetry={() => void sales.refetch()} isEmpty={({ total }) => total === 0}
      empty={<p className="px-4 pb-6 text-sm text-muted lg:px-6">No bills yet. Choose this customer while billing, and the bill is listed here.</p>}
    >
      {({ items, total, pageSize }) => (
        <div className="border-t border-line">
          <BillTable bills={items} stale={sales.isPlaceholderData} oneCustomer />
          <PageNav page={page} pageSize={pageSize} total={total} count={items.length} onPage={setPage} />
        </div>
      )}
    </AsyncView>
  );
}
