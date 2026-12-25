import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DetailsPane, Facts } from '@/components/layout/split';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { CustomerBills } from '@/features/sales';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { useCustomer, useDeleteCustomer } from '../hooks/useCustomers';
import { CustomerDialog } from './CustomerDialog';

/** One customer, with everything they bought. */
export function CustomerDetails({ customerId, onClose }: { customerId: string; onClose: () => void }) {
  const { can } = usePermission();
  const confirm = useConfirm();
  const customer = useCustomer(customerId);
  const remove = useDeleteCustomer();
  const { currency, format } = useMoney();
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
      onClose();
    },
  });
  return (
    <DetailsPane
      noun="customer" list="Customers" onClose={onClose}
      actions={data && can('customer.manage') && (
        <>
          <Button variant="outline" size="sm" leftIcon={Pencil} onClick={() => setEditing(true)}>Edit</Button>
          <Button variant="outline" size="sm" leftIcon={Trash2} onClick={askDelete}>Delete</Button>
        </>
      )}
    >
      <title>{`${title} · ${appConfig.name}`}</title>
      <AsyncView data={data} isLoading={customer.isLoading} error={customer.error && getErrorMessage(customer.error)} onRetry={() => void customer.refetch()}>
        {(ready) => (
          <>
            <div className="flex flex-col gap-5 p-4 lg:p-6">
              <div>
                <h2 className="text-xl font-semibold break-words">{ready.name}</h2>
                <p className="mt-1 text-3xl font-semibold tracking-tight break-words tabular-nums">{format(ready.spent)}</p>
                <p className="text-sm text-muted">{ready.bills === 1 ? 'spent on 1 bill' : `spent on ${ready.bills} bills`}</p>
              </div>
              <Facts facts={[['Phone', ready.phone], [currency === 'INR' ? 'GSTIN' : 'Tax number', ready.taxNumber], ['Address', ready.address], ['Last bill', ready.lastBillAt && formatMoment(ready.lastBillAt)]]} />
            </div>
            {can('sale.view') && <section className="flex flex-col gap-2"><h3 className="px-4 font-semibold lg:px-6">Bills</h3><CustomerBills customerId={ready.id} /></section>}
            {editing && <CustomerDialog customer={ready} onClose={() => setEditing(false)} />}
          </>
        )}
      </AsyncView>
    </DetailsPane>
  );
}
