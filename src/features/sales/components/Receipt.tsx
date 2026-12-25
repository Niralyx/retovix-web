import { createPortal } from 'react-dom';
import { useMoney } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import { formatMoment } from '@/utils/date';
import type { Sale } from '../services/sales.service';
import { formatQuantity, METHOD_LABELS } from '../utils/sales-text';

const row = 'flex justify-between gap-3';

/** A bill as it is printed, for paper that is 80 mm wide. */
export function Receipt({ sale, className }: { sale: Sale; className?: string }) {
  const { format } = useMoney();
  const { seller, title, number, soldAt, register, cashier, lines, subtotal, discount, taxInclusive, taxes, total, payments, received, change } = sale;
  const taxNumber = seller.taxNumber && `GSTIN: ${seller.taxNumber}`;
  return (
    <article aria-label={`Bill ${number}`} className={cn('w-[72mm] max-w-full bg-surface text-xs text-foreground', className)}>
      <header className="text-center">
        <p className="text-base font-semibold break-words">{seller.name}</p>
        {seller.legalName && seller.legalName !== seller.name && <p className="break-words">{seller.legalName}</p>}
        {seller.address.map((text) => <p key={text} className="break-words">{text}</p>)}
        {seller.phone && <p>Phone: {seller.phone}</p>}
        {taxNumber && <p>{taxNumber}</p>}
        <p className="mt-2 border-y border-dashed border-foreground py-1 font-semibold uppercase">{title}</p>
      </header>
      <div className="py-2">
        <p className={row}><span>Bill No.</span><span className="font-medium">{number}</span></p>
        <p className={row}><span>Date</span><span>{formatMoment(soldAt)}</span></p>
        <p className={row}><span>{register}</span><span className="text-end">{cashier}</span></p>
      </div>
      <ul className="border-y border-dashed border-foreground py-1">
        {lines.map(({ name, sku, hsnCode, quantity, unit, price, amount, taxRatePercent }) => (
          <li key={`${name}-${sku}`} className="py-1">
            <p className="font-medium break-words">{name}</p>
            <p className={row}><span>{formatQuantity(quantity)} {unit} × {format(price)}</span><span className="tabular-nums">{format(amount)}</span></p>
            {(hsnCode || taxRatePercent > 0) && <p>{[hsnCode && `HSN ${hsnCode}`, taxRatePercent > 0 && `Tax ${taxRatePercent}%`].filter(Boolean).join(' · ')}</p>}
          </li>
        ))}
      </ul>
      <div className="py-2 tabular-nums">
        <p className={row}><span>Subtotal</span><span>{format(subtotal)}</span></p>
        {discount > 0 && <p className={row}><span>Discount</span><span>-{format(discount)}</span></p>}
        {!taxInclusive && taxes.map(({ name, ratePercent, taxable, amount }) => <p key={`${name}-${ratePercent}`} className={row}><span>{name} {ratePercent}% on {format(taxable)}</span><span>{format(amount)}</span></p>)}
        <p className={cn(row, 'mt-1 border-t border-foreground pt-1 text-base font-semibold')}><span>Total</span><span>{format(total)}</span></p>
      </div>
      {taxInclusive && taxes.length > 0 && (
        <div className="border-t border-dashed border-foreground py-2 tabular-nums">
          <p className="font-medium">Tax included in the total</p>
          {taxes.map(({ name, ratePercent, taxable, amount }) => <p key={`${name}-${ratePercent}`} className={row}><span>{name} {ratePercent}% on {format(taxable)}</span><span>{format(amount)}</span></p>)}
        </div>
      )}
      <div className="border-t border-dashed border-foreground py-2 tabular-nums">
        {payments.map(({ method, amount, reference }) => <p key={method} className={row}><span className="break-all">{METHOD_LABELS[method]}{reference && ` (${reference})`}</span><span>{format(amount)}</span></p>)}
        {change > 0 && <><p className={row}><span>Received</span><span>{format(received)}</span></p><p className={row}><span>Change</span><span>{format(change)}</span></p></>}
      </div>
      <p className="border-t border-dashed border-foreground pt-2 text-center">Thank you. Please visit again.</p>
    </article>
  );
}

/** Not on the screen, and the only thing on paper: see `print-area` in base.css. Print it with `window.print()`. */
export function PrintedReceipt({ sale }: { sale: Sale }) {
  return createPortal(<div aria-hidden className="print-area"><Receipt sale={sale} /></div>, document.body);
}
