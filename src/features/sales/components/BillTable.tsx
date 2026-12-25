import { generatePath, Link } from 'react-router-dom';
import { rowLink } from '@/components/layout/split';
import { ROUTES } from '@/config/routes';
import { useMoney } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import { formatMoment } from '@/utils/date';
import type { SaleRow } from '../services/sales.service';
import { METHOD_LABELS } from '../utils/sales-text';

const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

interface BillTableProps {
  bills: SaleRow[];
  stale: boolean;
  /** The bill beside the list. */
  openId?: string | undefined;
  /** Search and page of the list, which stay while a bill is open. */
  search?: string;
  /** Leaves out the name when all bills are of one customer. */
  oneCustomer?: boolean;
}

/** Shows fewer columns in a narrow place. */
export function BillTable({ bills, stale, openId, search = '', oneCustomer }: BillTableProps) {
  const { format } = useMoney();
  return (
    <table aria-busy={stale} className={cn('w-full text-sm', stale && 'opacity-60')}>
      <thead className="border-b border-line text-xs text-muted">
        <tr>
          <th scope="col" className={`${cell} ps-4 md:ps-6`}>Bill number</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Date</th><th scope="col" className={`${cell} hidden @4xl:table-cell`}>Register</th>
          <th scope="col" className={`${amount} hidden @4xl:table-cell`}>Items</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Paid by</th><th scope="col" className={`${amount} pe-4 md:pe-6`}>Total</th>
        </tr>
      </thead>
      <tbody>
        {bills.map(({ id, number, soldAt, branch, register, cashier, customer, itemsCount, methods, total: sum, refunded, cancelled }) => {
          const paid = methods.map((method) => METHOD_LABELS[method]).join(', ');
          return (
            <tr key={id} className={cn('relative border-b border-line', id === openId ? 'bg-primary-subtle' : 'hover:bg-page')}>
              <td className={`${cell} ps-4 md:ps-6`}>
                <Link to={{ pathname: generatePath(ROUTES.invoice, { saleId: id }), search }} aria-current={id === openId ? 'true' : undefined} className={rowLink}>{number}</Link>
                {customer && !oneCustomer && <p className="mt-0.5 text-xs break-words text-muted">{customer}</p>}
                <p className="mt-0.5 text-xs text-muted @2xl:hidden">{formatMoment(soldAt)}{paid && ` · ${paid}`}</p>
              </td>
              <td className={`${cell} hidden @2xl:table-cell`}>{formatMoment(soldAt)}<p className="text-xs text-muted">{cashier}</p></td>
              <td className={`${cell} hidden @4xl:table-cell`}>{register}<p className="text-xs text-muted">{branch}</p></td>
              <td className={`${amount} hidden @4xl:table-cell`}>{itemsCount}</td><td className={`${cell} hidden @2xl:table-cell`}>{paid}</td><td className={`${amount} font-medium pe-4 md:pe-6`}><span className={cancelled ? 'text-muted line-through' : undefined}>{format(sum)}</span>{cancelled && <p className="text-xs font-normal text-danger">Cancelled</p>}{refunded > 0 && <p className="text-xs font-normal text-muted">{refunded < sum ? `${format(refunded)} returned` : 'Returned'}</p>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
