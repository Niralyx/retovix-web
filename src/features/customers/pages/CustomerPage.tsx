import { ChevronLeft, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { CustomerBills } from '@/features/sales';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { CustomerDialog } from '../components/CustomerDialog';
import { useCustomer, useDeleteCustomer } from '../hooks/useCustomers';
import type { Customer } from '../services/customers.service';

/** One customer, with everything they bought. */
export function CustomerPage() {
  const { customerId = '' } = useParams();
  const navigate = useNavigate();
  const { can } = usePermission();
  const confirm = useConfirm();
  const customer = useCustomer(customerId);
  const remove = useDeleteCustomer();
  const [editing, setEditing] = useState(false);
  const { data } = customer;
  const title = data?.name ?? 'Customer';
  const askDelete = () => void confirm({
    title: `Delete ${title}?`, message: 'Bills that are saved already keep the name and number on them. The list of what this customer bought is gone.', confirmLabel: 'Delete', variant: 'danger',
    onConfirm: async () => {
      try {
        await remove.mutateAsync(customerId);
      } catch (error) {
        throw new Error(getErrorMessage(error), { cause: error });
      }
      toast.success(`${title} is deleted.`);
      void navigate(ROUTES.customers, { replace: true });
    },
  });
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${title} · ${appConfig.name}`}</title>
      <header className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 md:px-6">
        <Link to={ROUTES.customers} aria-label="Back to customers" className="-ms-2 grid size-8 place-items-center rounded-md hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus"><ChevronLeft aria-hidden className="size-5" /></Link>
        <h1 className="min-w-0 flex-1 text-lg font-medium break-words">{title}</h1>
        {data && can('customer.manage') && (
          <div className="ms-auto flex gap-2"><Button variant="outline" leftIcon={Pencil} onClick={() => setEditing(true)}>Edit</Button><Button variant="outline" leftIcon={Trash2} onClick={askDelete}>Delete</Button></div>
        )}
      </header>
      <AsyncView data={data} isLoading={customer.isLoading} error={customer.error && getErrorMessage(customer.error)} onRetry={() => void customer.refetch()}>
        {(ready) => (
          <div className="flex flex-col gap-6 pt-6 pb-32">
            <Details customer={ready} />
            {can('sale.view') && <section className="flex flex-col gap-3"><h2 className="px-4 text-base font-medium md:px-6">Bills</h2><CustomerBills customerId={ready.id} /></section>}
            {editing && <CustomerDialog customer={ready} onClose={() => setEditing(false)} />}
          </div>
        )}
      </AsyncView>
    </div>
  );
}

function Details({ customer: { phone, taxNumber, address, bills, spent, lastBillAt } }: { customer: Customer }) {
  const { currency, format } = useMoney();
  const facts = [['Phone', phone], [currency === 'INR' ? 'GSTIN' : 'Tax number', taxNumber], ['Address', address], ['Last bill', lastBillAt && formatMoment(lastBillAt)]].filter(([, text]) => text);
  return (
    <div className="flex flex-col gap-6 px-4 text-sm md:px-6">
      {facts.length > 0 && <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">{facts.map(([label, text]) => <div key={label}><dt className="text-muted">{label}</dt><dd className="mt-0.5 break-words">{text}</dd></div>)}</dl>}
      <dl className="grid max-w-md grid-cols-2 gap-3">
        {[['Bills', String(bills)], ['Spent', format(spent)]].map(([label, text]) => <div key={label} className="rounded-md border border-line p-4"><dt className="text-muted">{label}</dt><dd className="mt-1 text-lg font-semibold break-words tabular-nums">{text}</dd></div>)}
      </dl>
    </div>
  );
}
