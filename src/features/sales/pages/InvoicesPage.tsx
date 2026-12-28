import { ReceiptText } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { SplitView } from '@/components/layout/split';
import { PageNav } from '@/components/shared/pagination';
import { AsyncView, EmptyState, NoResults } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/fields';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { getErrorMessage } from '@/services/api-error';
import { BillTable } from '../components/BillTable';
import { InvoiceDetails } from '../components/InvoiceDetails';
import { SaleFilters } from '../components/SaleFilters';
import { useSaleFilter } from '../hooks/useSaleFilter';
import { useSales } from '../hooks/useSales';

/** Every bill, newest first, and the open one beside them. */
export function InvoicesPage() {
  const navigate = useNavigate();
  const { saleId } = useParams();
  const address = useLocation().search;
  const filter = useSaleFilter();
  const { query, change, count, clearAll, cleared } = filter;
  const { search, page } = query;
  const sales = useSales(query);
  return (
    <SplitView details={saleId && <InvoiceDetails key={saleId} saleId={saleId} onClose={() => void navigate({ pathname: ROUTES.invoices, search: address })} />}>
      {!saleId && <title>{`Invoices · ${appConfig.name}`}</title>}
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="text-lg font-semibold">Invoices</h1>
        <SearchInput label="Search invoices" hideLabel placeholder="Bill number or customer" maxLength={30} className="w-full md:ms-auto md:w-72" key={cleared} defaultValue={cleared ? '' : search} onSearch={(text) => { if (text.trim() !== search) change({ search: text.trim() }); }} />
      </header>
      <SaleFilters filter={filter} paidLabel="Paid by" />
      <AsyncView
        data={sales.data} isLoading={sales.isLoading} error={sales.error && getErrorMessage(sales.error)} onRetry={() => void sales.refetch()} isEmpty={({ total }) => total === 0}
        empty={<div className="p-4 md:p-6">{search || count ? <NoResults onClear={clearAll} /> : <EmptyState icon={ReceiptText} title="No invoices yet" description="Every bill you make at a register is listed here." action={<Button onClick={() => void navigate(ROUTES.pos)}>Start Billing</Button>} />}</div>}
      >
        {({ items, total, pageSize }) => (
          <>
            <BillTable bills={items} stale={sales.isPlaceholderData} openId={saleId} search={address} />
            <PageNav page={page} pageSize={pageSize} total={total} count={items.length} onPage={(next) => change({ page: next > 1 ? String(next) : '' })} />
          </>
        )}
      </AsyncView>
    </SplitView>
  );
}
