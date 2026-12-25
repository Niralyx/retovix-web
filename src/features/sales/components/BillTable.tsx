import { generatePath, Link } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useMoney } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import { formatMoment } from '@/utils/date';
import type { SaleRow } from '../services/sales.service';
import { METHOD_LABELS } from '../utils/sales-text';

const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

export function BillTable({ bills, stale }: { bills: SaleRow[]; stale: boolean }) {
  const { format } = useMoney();
  return (
    <table aria-busy={stale} className={cn('w-full text-sm', stale && 'opacity-60')}>
      <thead className="border-b border-line bg-page text-xs text-muted uppercase">
        <tr>
          <th scope="col" className={`${cell} md:ps-6`}>Bill number</th><th scope="col" className={`${cell} hidden md:table-cell`}>Date</th><th scope="col" className={`${cell} hidden lg:table-cell`}>Register</th>
          <th scope="col" className={`${amount} hidden lg:table-cell`}>Items</th><th scope="col" className={`${cell} hidden md:table-cell`}>Paid by</th><th scope="col" className={`${amount} md:pe-6`}>Total</th>
        </tr>
      </thead>
      <tbody>
        {bills.map(({ id, number, soldAt, branch, register, cashier, customer, itemsCount, methods, total: sum, refunded, cancelled }) => {
          const paid = methods.map((method) => METHOD_LABELS[method]).join(', ');
          return (
            <tr key={id} className="border-b border-line hover:bg-page">
              <td className={`${cell} md:ps-6`}>
                <Link to={generatePath(ROUTES.invoice, { saleId: id })} className={`font-medium text-primary hover:underline ${focus}`}>{number}</Link>
                {customer && <p className="mt-0.5 text-xs break-words text-muted">{customer}</p>}
                <p className="mt-0.5 text-xs text-muted md:hidden">{formatMoment(soldAt)}{paid && ` · ${paid}`}</p>
              </td>
              <td className={`${cell} hidden md:table-cell`}>{formatMoment(soldAt)}<p className="text-xs text-muted">{cashier}</p></td>
              <td className={`${cell} hidden lg:table-cell`}>{register}<p className="text-xs text-muted">{branch}</p></td>
              <td className={`${amount} hidden lg:table-cell`}>{itemsCount}</td><td className={`${cell} hidden md:table-cell`}>{paid}</td><td className={`${amount} font-medium md:pe-6`}><span className={cancelled ? 'text-muted line-through' : undefined}>{format(sum)}</span>{cancelled && <p className="text-xs font-normal text-danger">Cancelled</p>}{refunded > 0 && <p className="text-xs font-normal text-muted">{refunded < sum ? `${format(refunded)} returned` : 'Returned'}</p>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
