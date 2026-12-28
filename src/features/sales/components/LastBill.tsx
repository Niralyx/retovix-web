import { Printer } from 'lucide-react';
import { Printed } from '@/components/shared/receipt';
import { Button } from '@/components/ui/button';
import { useMoney } from '@/features/onboarding';
import { formatMoment } from '@/utils/date';
import { useSale } from '../hooks/useSales';
import { Receipt } from './Receipt';

/** For the customer who asks again after paying: the total, the change and the paper of the bill before. */
export function LastBill({ id }: { id: string }) {
  const { format } = useMoney();
  const { data: sale } = useSale(id);
  if (!sale || sale.cancelled) return null;
  const row = 'flex items-baseline justify-between gap-3';
  return (
    <section aria-label="Last bill" className="flex flex-col gap-3 rounded-md border border-line p-4 text-sm">
      <div>
        <h3 className="font-semibold">Last Bill</h3>
        <p className="text-xs text-muted">{sale.number} · {formatMoment(sale.soldAt)}</p>
      </div>
      <dl className="flex flex-col gap-1.5 tabular-nums">
        <div className={row}><dt className="text-muted">Total</dt><dd className="text-base font-semibold">{format(sale.total)}</dd></div>
        {sale.change > 0 && <div className={row}><dt className="text-muted">Change given back</dt><dd className="text-base font-semibold">{format(sale.change)}</dd></div>}
      </dl>
      <Button variant="outline" leftIcon={Printer} fullWidth onClick={() => window.print()}>Print Again</Button>
      <Printed><Receipt sale={sale} /></Printed>
    </section>
  );
}
