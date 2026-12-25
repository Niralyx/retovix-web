import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useMoney } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import { formatMoment } from '@/utils/date';
import type { Sale, SaleReturn, SoldLine, Totals } from '../services/sales.service';
import { formatQuantity, METHOD_LABELS, signed } from '../utils/sales-text';

const row = 'flex justify-between gap-3';
const part = 'border-t border-dashed border-foreground py-2 tabular-nums';

interface PaperProps {
  document: Totals & Pick<Sale, 'seller' | 'customer' | 'title' | 'number' | 'register' | 'cashier'> & { lines: (SoldLine & { note?: string })[] };
  label: string;
  /** Below the number: date, and the bill of a return. */
  facts: [string, string][];
  totalLabel: string;
  cancelled?: boolean;
  /** How the money moved. */
  children: ReactNode;
  className?: string | undefined;
}

/** What a bill and a credit note share, for paper that is 80 mm wide. */
function Paper({ document: { seller, customer, title, number, register, cashier, lines, subtotal, discount, taxInclusive, taxes, rounding, total }, label, facts, totalLabel, cancelled, children, className }: PaperProps) {
  const { currency, format } = useMoney();
  const taxRows = taxes.map(({ name, ratePercent, taxable, amount }) => <p key={`${name}-${ratePercent}`} className={row}><span>{name} {ratePercent}% on {format(taxable)}</span><span>{format(amount)}</span></p>);
  const buyer = customer ? [['Customer', customer.name], ['Phone', customer.phone], [currency === 'INR' ? 'GSTIN' : 'Tax number', customer.taxNumber], ['Address', customer.address]].filter(([, text]) => text) : [];
  return (
    <article aria-label={label} className={cn('w-[72mm] max-w-full bg-surface text-xs text-foreground', className)}>
      <header className="text-center">
        <p className="text-base font-semibold break-words">{seller.name}</p>
        {seller.legalName && seller.legalName !== seller.name && <p className="break-words">{seller.legalName}</p>}
        {seller.address.map((text) => <p key={text} className="break-words">{text}</p>)}
        {seller.phone && <p>Phone: {seller.phone}</p>}
        {seller.taxNumber && <p>{`GSTIN: ${seller.taxNumber}`}</p>}
        <p className="mt-2 border-y border-dashed border-foreground py-1 font-semibold uppercase">{title}</p>
        {cancelled && <p className="mt-2 border-2 border-foreground py-1 text-base font-semibold uppercase">Cancelled</p>}
      </header>
      <div className="py-2">
        <p className={row}><span>No.</span><span className="font-medium">{number}</span></p>
        {facts.map(([name, text]) => <p key={name} className={row}><span>{name}</span><span className="min-w-0 text-end break-words">{text}</span></p>)}
        <p className={row}><span>{register}</span><span className="text-end">{cashier}</span></p>
      </div>
      {buyer.length > 0 && <div className="border-t border-dashed border-foreground py-2">{buyer.map(([name, text]) => <p key={name} className={row}><span className="shrink-0">{name}</span><span className="min-w-0 text-end break-words">{text}</span></p>)}</div>}
      <ul className="border-y border-dashed border-foreground py-1">
        {lines.map(({ name, sku, hsnCode, quantity, unit, price, amount, taxRatePercent, note }) => (
          <li key={`${name}-${sku}`} className="py-1">
            <p className="font-medium break-words">{name}</p>
            <p className={row}><span>{formatQuantity(quantity)} {unit} × {format(price)}</span><span className="tabular-nums">{format(amount)}</span></p>
            {(hsnCode || taxRatePercent > 0 || note) && <p>{[hsnCode && `HSN ${hsnCode}`, taxRatePercent > 0 && `Tax ${taxRatePercent}%`, note].filter(Boolean).join(' · ')}</p>}
          </li>
        ))}
      </ul>
      <div className="py-2 tabular-nums">
        <p className={row}><span>Subtotal</span><span>{format(subtotal)}</span></p>
        {discount > 0 && <p className={row}><span>Discount</span><span>-{format(discount)}</span></p>}
        {!taxInclusive && taxRows}
        {rounding !== 0 && <p className={row}><span>Round off</span><span>{signed(rounding, format)}</span></p>}
        <p className={cn(row, 'mt-1 border-t border-foreground pt-1 text-base font-semibold')}><span>{totalLabel}</span><span>{format(total)}</span></p>
      </div>
      {taxInclusive && taxes.length > 0 && <div className={part}><p className="font-medium">Tax included in the total</p>{taxRows}</div>}
      {children}
    </article>
  );
}

export function Receipt({ sale, className }: { sale: Sale; className?: string }) {
  const { format } = useMoney();
  const { number, soldAt, payments, received, change, cancelled } = sale;
  return (
    <Paper document={sale} label={`Bill ${number}`} facts={[['Date', formatMoment(soldAt)]]} totalLabel="Total" cancelled={Boolean(cancelled)} className={className}>
      <div className={part}>
        {payments.map(({ method, amount, reference }) => <p key={method} className={row}><span className="break-all">{METHOD_LABELS[method]}{reference && ` (${reference})`}</span><span>{format(amount)}</span></p>)}
        {change > 0 && <><p className={row}><span>Received</span><span>{format(received)}</span></p><p className={row}><span>Change</span><span>{format(change)}</span></p></>}
      </div>
      {!cancelled && <p className="border-t border-dashed border-foreground pt-2 text-center">Thank you. Please visit again.</p>}
    </Paper>
  );
}

/** What the customer gets for a return. */
export function CreditNote({ note, className }: { note: SaleReturn; className?: string }) {
  const { format } = useMoney();
  const { number, saleNumber, returnedAt, reason, lines, refund } = note;
  return (
    <Paper
      document={{ ...note, lines: lines.map(({ restocked, ...line }) => ({ ...line, ...(restocked === false && { note: 'Damaged' }) })) }}
      label={`Return ${number}`} facts={[['For bill', saleNumber], ['Date', formatMoment(returnedAt)], ['Reason', reason]]} totalLabel="Refund" className={className}
    >
      {refund && <div className={part}><p className={row}><span className="break-all">Paid back by {METHOD_LABELS[refund.method]}{refund.reference && ` (${refund.reference})`}</span><span>{format(refund.amount)}</span></p></div>}
    </Paper>
  );
}

/** Not on the screen, and the only thing on paper: see `print-area` in base.css. Print it with `window.print()`. */
export function Printed({ children }: { children: ReactNode }) {
  return createPortal(<div aria-hidden className="print-area">{children}</div>, document.body);
}
