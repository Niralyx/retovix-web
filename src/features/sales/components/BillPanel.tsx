import { ChevronLeft, Pause, ReceiptText, Tag, Trash2, UserRound, UserRoundPlus, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useConfirm } from '@/components/shared/confirm';
import { EmptyState } from '@/components/shared/states';
import { Alert } from '@/components/ui/alert';
import { Button, IconButton } from '@/components/ui/button';
import { NumberInput } from '@/components/ui/fields';
import { ROUTES } from '@/config/routes';
import { useMoney } from '@/features/onboarding';
import { usePermission } from '@/features/auth';
import { cn } from '@/lib/cn';
import { ApiError, getErrorMessage } from '@/services/api-error';
import type { BillLine, useBill } from '../hooks/useBill';
import type { useQuote } from '../hooks/useSales';
import type { Discount, PosStart, Quote } from '../services/sales.service';
import { formatQuantity, signed } from '../utils/sales-text';
import { DiscountDialog } from './DiscountDialog';

const row = 'flex items-baseline justify-between gap-3';
const link = 'rounded-md text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const discountText = ({ type, value }: Discount, format: (amount: number) => string) => (type === 'percent' ? `${formatQuantity(value)}%` : format(value));

interface BillPanelProps {
  bill: ReturnType<typeof useBill>;
  quote: ReturnType<typeof useQuote>;
  tax: PosStart['tax'];
  /** The most discount this person may give, in percent. Null: no limit. */
  discountLimit: PosStart['discountLimit'];
  /** The totals belong to what is shown, and everything is in stock. */
  ready: boolean;
  /** While the customer pays, nothing on it changes. */
  locked: boolean;
  onPay: () => void;
  onCustomer: () => void;
  /** Undefined: the bill is not ready for it. */
  onHold: (() => void) | undefined;
  /** The way to the bills on hold, while this one is empty. */
  held: ReactNode;
  /** The bill before this one, while this one is empty. */
  last: ReactNode;
  /** Phones show the items or the bill. */
  onBack: () => void;
  className?: string;
}

export function BillPanel({ bill: { bill, setQuantity, setLineDiscount, setDiscount, setCustomer, remove, clear }, quote, tax, discountLimit, ready, locked, onPay, onCustomer, onHold, held, last, onBack, className }: BillPanelProps) {
  const { format } = useMoney();
  const { can } = usePermission();
  const canSetTax = can('business.manage');
  const canSeeCustomers = can('customer.view');
  const confirm = useConfirm();
  const [editing, setEditing] = useState<string | null>(null);
  const { lines, discount, customer } = bill;
  const problems = quote.error instanceof ApiError ? quote.error.fieldErrors : {};
  const data = lines.length && !quote.error ? quote.data : undefined;
  const line = lines.find(({ item }) => item.variantId === editing);
  const amountOf = (variantId: string) => data?.lines.find((one) => one.variantId === variantId)?.amount ?? 0;
  /** One of the lines: it is shown there. */
  const onLines = Object.keys(problems).some((field) => field.startsWith('lines.'));
  return (
    <section aria-label="Bill" inert={locked} className={cn('min-h-0 w-full flex-col bg-counter md:p-4 lg:w-110 lg:shrink-0', className)}>
      <div className={"flex min-h-0 flex-1 flex-col overflow-hidden bg-surface md:rounded-md md:border md:border-line"}>
        <header className="flex min-h-12 shrink-0 items-center gap-2 border-b border-line px-3 md:px-4">
          <IconButton icon={ChevronLeft} label="Back to items" className="lg:hidden" onClick={onBack} />
          <h2 className="text-base font-semibold">Current Bill</h2>
          <div className={cn('ms-auto flex items-center gap-1', locked && 'invisible')}>
            {!lines.length && held}
            {lines.length > 0 && <Button variant="ghost" size="sm" leftIcon={Pause} disabled={!onHold} onClick={onHold}>Hold<span className="hidden font-normal lg:inline"> (F8)</span></Button>}
            {lines.length > 0 && (
              <Button
                variant="ghost" size="sm" leftIcon={Trash2}
                onClick={() => void confirm({ title: 'Clear this bill?', message: 'All its items are removed. Nothing was saved yet.', confirmLabel: 'Clear', variant: 'danger', onConfirm: clear })}
              >
                Clear
              </Button>
            )}
          </div>
        </header>
        {customer ? (
          <div className="flex items-center gap-2 border-b border-line px-3 py-1.5 text-sm md:px-4">
            <UserRound aria-hidden className="size-4 shrink-0 text-muted" />
            <button type="button" aria-label={`Customer: ${customer.name}`} onClick={onCustomer} className={cn(link, 'min-h-8 min-w-0 truncate text-start font-medium')}>{customer.name}</button>
            {customer.phone && <span className="shrink-0 text-xs text-muted">{customer.phone}</span>}
            <IconButton icon={X} size="sm" label={`Remove ${customer.name} from the bill`} className="ms-auto" onClick={() => setCustomer(null)} />
          </div>
        ) : canSeeCustomers && (
          <div className="border-b border-line px-1.5 py-1.5 md:px-2.5"><Button variant="ghost" size="sm" leftIcon={UserRoundPlus} onClick={onCustomer}>Add Customer<span className="hidden font-normal lg:inline">(F7)</span></Button></div>
        )}
        <div className="relative min-h-24 scrollbar-slim flex-1 overflow-y-auto">
          {lines.length ? (
            <ul>
              {lines.map((one, i) => {
                const { variantId } = one.item;
                const problem = Object.entries(problems).find(([field]) => field.startsWith(`lines.${i}.`))?.[1];
                return (
                  <Line
                    key={variantId} line={one} priced={data?.lines.find((priced) => priced.variantId === variantId)} stale={quote.isPlaceholderData} {...(problem && { problem })}
                    onQuantity={(quantity) => setQuantity(variantId, quantity)} onDiscount={one.discount || discountLimit !== 0 ? () => setEditing(variantId) : undefined} onRemove={() => remove(variantId)}
                  />
                );
              })}
            </ul>
          ) : <div className="flex flex-col gap-4 p-4"><EmptyState icon={ReceiptText} title="The bill is empty" description="Scan a barcode, or tap an item." />{last}</div>}
      </div>
      {lines.length > 0 && (
        <footer className="flex shrink-0 flex-col gap-3 border-t border-line p-3 md:p-4">
          {quote.error && !onLines && <Alert variant="error" action={<Button variant="outline" size="sm" onClick={() => void quote.refetch()}>Try again</Button>}>{problems.discount ?? getErrorMessage(quote.error)}</Alert>}
          <div aria-busy={quote.isPlaceholderData} className={cn('flex flex-col gap-1.5 text-sm tabular-nums', quote.isPlaceholderData && 'opacity-60')}>
            {data && <p className={row}><span className="text-muted">Subtotal</span><span>{format(data.subtotal)}</span></p>}
            <p className={row}>
              {(discount || discountLimit !== 0) ? <button type="button" className={link} onClick={() => setEditing('bill')}>{discount ? `Bill discount (${discountText(discount, format)})` : 'Add bill discount'}</button> : <span className="text-muted">Discount</span>}
              {data && data.discount > 0 && <span><span className="sr-only">All discounts: </span>-{format(data.discount)}</span>}
            </p>
            {data?.taxes.map(({ name, ratePercent, amount }) => <p key={`${name}-${ratePercent}`} className={cn(row, 'text-muted')}><span>{name} {ratePercent}%{data.taxInclusive && ' (included)'}</span><span>{format(amount)}</span></p>)}
            {data && data.rounding !== 0 && <p className={cn(row, 'text-muted')}><span>Round off</span><span>{signed(data.rounding, format)}</span></p>}
            {tax === 'no_gstin' && <p className="text-xs text-muted">No GST is charged, because this business has no GSTIN. {canSetTax && <Link to={ROUTES.gstSettings} className={link}>GST settings</Link>}</p>}
          </div>
          <p className={cn(row, 'border-t border-line pt-3', quote.isPlaceholderData && 'opacity-60')}>
            <span className="font-medium">Total</span><span className="text-3xl leading-none font-bold tracking-tight tabular-nums">{data && format(data.total)}</span>
          </p>
          {!locked && <Button size="lg" fullWidth disabled={!ready} onClick={onPay} className="h-13 text-lg font-semibold">Pay<span className="hidden text-sm font-normal lg:inline"> (F9)</span></Button>}
        </footer>
      )}
      </div>
      {editing === 'bill' && <DiscountDialog target="the bill" value={discount} amount={data?.lines.reduce((sum, { net }) => sum + net, 0) ?? 0} limit={discountLimit} onSave={setDiscount} onClose={() => setEditing(null)} />}
      {line && <DiscountDialog target={line.item.name} value={line.discount} amount={amountOf(line.item.variantId)} limit={discountLimit} onSave={(value) => setLineDiscount(line.item.variantId, value)} onClose={() => setEditing(null)} />}
    </section>
  );
}

interface LineProps {
  line: BillLine;
  priced: Quote['lines'][number] | undefined;
  stale: boolean;
  problem?: string;
  onQuantity: (quantity: number | null) => void;
  /** Undefined: this person gives none. */
  onDiscount: (() => void) | undefined;
  onRemove: () => void;
}

function Line({ line: { item, quantity, discount }, priced, stale, problem, onQuantity, onDiscount, onRemove }: LineProps) {
  const { format } = useMoney();
  const { name, unit, decimals } = item;
  const price = priced?.price ?? item.price ?? 0;
  const short = priced && priced.onHand !== null && (quantity ?? 0) > priced.onHand ? (priced.onHand > 0 ? `Only ${formatQuantity(priced.onHand)} in stock` : 'Out of stock') : undefined;
  const error = quantity ? (problem ?? short) : 'Enter the quantity';
  return (
    <li className="flex flex-col gap-1.5 border-b border-line px-3 py-2.5 text-sm last:border-b-0 md:px-4">
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 font-medium leading-snug break-words">{name}</p>
        <p className={cn('shrink-0 font-semibold tabular-nums', stale && 'opacity-60')}>{priced ? format(priced.net) : ''}</p>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="min-w-0 flex-1 truncate text-xs text-muted">{format(price)}{unit && ` / ${unit}`}</span>
        <NumberInput
          label={`Quantity of ${name}`} hideLabel size="sm" value={quantity} onChange={onQuantity}
          min={0} max={1_000_000} precision={decimals} align="end" controlClassName="w-28 border-line bg-subtle"
        />
        {onDiscount && (discount ? (
          <Button variant="ghost" size="sm" leftIcon={Tag} aria-label={`Discount on ${name}`} className="px-2 text-xs text-primary" onClick={onDiscount}>
            -{discountText(discount, format)}
          </Button>
        ) : (
          <IconButton icon={Tag} size="sm" label={`Discount on ${name}`} className="text-muted" onClick={onDiscount} />
        ))}
        <IconButton icon={Trash2} size="sm" label={`Remove ${name}`} className="text-muted hover:text-danger" onClick={onRemove} />
      </div>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </li>
  );
}
