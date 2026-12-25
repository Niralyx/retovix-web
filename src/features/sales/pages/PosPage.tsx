import { ChevronLeft, ListRestart, Wallet } from 'lucide-react';
import { useState } from 'react';
import { generatePath, Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { AsyncView, EmptyState, OfflineBanner } from '@/components/shared/states';
import { Button, type ButtonProps } from '@/components/ui/button';
import { PageLoader } from '@/components/ui/loader';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { CustomerPicker } from '@/features/customers';
import { useMoney } from '@/features/onboarding';
import { useRegisters } from '@/features/registers';
import { ApiError, getErrorMessage } from '@/services/api-error';
import { BillPanel } from '../components/BillPanel';
import { HeldBillsDialog } from '../components/HeldBillsDialog';
import { HoldDialog } from '../components/HoldDialog';
import { ItemPicker } from '../components/ItemPicker';
import { PaymentDialog } from '../components/PaymentDialog';
import { SaleDoneDialog } from '../components/SaleDoneDialog';
import { useBill } from '../hooks/useBill';
import { useFunctionKey } from '../hooks/useFunctionKey';
import { useCheckout, useHeldBills, useHoldBill, usePosStart, useQuote } from '../hooks/useSales';
import type { PaymentRequest, PosStart, Sale } from '../services/sales.service';

/** "Billing" in the menu: straight to the open register, or to the registers to open or choose one. */
export function PosEntryPage() {
  const { data, error, refetch } = useRegisters();
  if (error) return <main className="p-6"><AsyncView data={undefined} isLoading={false} error={getErrorMessage(error)} onRetry={() => void refetch()}>{() => null}</AsyncView></main>;
  if (!data) return <PageLoader />;
  const open = data.registers.flatMap(({ session }) => (session ? [session.id] : []));
  return <Navigate to={open.length === 1 && open[0] ? generatePath(ROUTES.posSession, { sessionId: open[0] }) : ROUTES.registers} replace />;
}

/** The billing screen of an open register. It fills the window, without the menu. */
export function PosPage() {
  const { sessionId = '' } = useParams();
  const navigate = useNavigate();
  const start = usePosStart(sessionId);
  const { data, error } = start;
  const closed = error instanceof ApiError && (error.code === 'REGISTER_NOT_OPEN' || error.status === 404);
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-page">
      <title>{`Billing · ${appConfig.name}`}</title>
      <OfflineBanner />
      <header className="flex h-header shrink-0 items-center gap-2 border-b border-line bg-surface px-3 md:px-4">
        <Link to={ROUTES.registers} aria-label="Leave billing" className="-ms-1 grid size-9 shrink-0 place-items-center rounded-md hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus"><ChevronLeft aria-hidden className="size-5" /></Link>
        <h1 className="min-w-0 truncate text-base font-medium">{data?.register ?? 'Billing'}</h1>
        {data && <p className="truncate border-s border-control-line ps-2 text-sm text-muted max-sm:hidden">{data.branch}</p>}
        {data && <Button variant="outline" size="sm" leftIcon={Wallet} className="ms-auto" onClick={() => void navigate(generatePath(ROUTES.session, { sessionId }))}>Cash &amp; Closing</Button>}
      </header>
      {closed ? (
        <main className="p-4 md:p-6"><EmptyState title="This register is not open" description="Open it with its cash first. Then you can bill." action={<Button onClick={() => void navigate(ROUTES.registers)}>Go to POS Registers</Button>} /></main>
      ) : (
        <main className="flex min-h-0 flex-1 flex-col">
          <AsyncView data={data} isLoading={start.isLoading} error={error && getErrorMessage(error)} onRetry={() => void start.refetch()}>
            {(ready) => <Billing key={ready.sessionId} start={ready} />}
          </AsyncView>
        </main>
      )}
    </div>
  );
}

function Billing({ start }: { start: PosStart }) {
  const { sessionId } = start;
  const { format } = useMoney();
  const bill = useBill(sessionId);
  const [side, setSide] = useState<'items' | 'bill'>('items');
  const [paying, setPaying] = useState(false);
  const [holding, setHolding] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const waiting = useHeldBills(sessionId).data?.items.length ?? 0;
  const holdBill = useHoldBill();
  const [done, setDone] = useState<Sale | null>(null);
  const checkout = useCheckout();

  const { id, lines, discount, customer } = bill.bill;
  const customerId = customer?.id ?? null;
  const complete = lines.length > 0 && lines.every(({ quantity }) => quantity);
  const request = complete ? { sessionId, discount, lines: lines.map(({ item, quantity, discount: own }) => ({ variantId: item.variantId, quantity: quantity ?? 0, discount: own })) } : null;
  const quote = useQuote(request);
  const { data } = quote;
  const inStock = data?.lines.every(({ variantId, onHand }) => onHand === null || (lines.find(({ item }) => item.variantId === variantId)?.quantity ?? 0) <= onHand);
  const ready = Boolean(request && data && inStock && !quote.isFetching && !quote.isPlaceholderData && !quote.error);
  const pay = () => { if (ready) setPaying(true); };
  useFunctionKey('F9', pay);
  /** Also what is out of stock can wait. */
  const canHold = Boolean(request && data && !quote.isPlaceholderData && !quote.error);
  const hold = () => { if (canHold) setHolding(true); };
  useFunctionKey('F8', hold);
  const canSeeCustomers = usePermission().can('customer.view');
  const [asking, setAsking] = useState(false);
  const chooseCustomer = () => { if (canSeeCustomers) setAsking(true); };
  useFunctionKey('F7', chooseCustomer);

  const save = async (payments: PaymentRequest[]) => {
    if (!request || !data) return;
    try {
      const sale = await checkout.mutateAsync({ request: { ...request, customerId, payments, expectedTotal: data.total }, billId: id });
      setDone(sale);
      setPaying(false);
      setSide('items');
      bill.clear();
    } catch (error) {
      // Something about the bill itself: the cashier has to look at it.
      const aboutBill = error instanceof ApiError && (error.status === 409 || Object.keys(error.fieldErrors).some((field) => /^(lines|discount|customerId)/.test(field)));
      if (!aboutBill) throw error;
      setPaying(false);
      toast.error(Object.values(error.fieldErrors)[0] ?? getErrorMessage(error));
    }
  };

  const saveHeld = async (name: string) => {
    if (!request) return;
    await holdBill.mutateAsync({ request: { ...request, name, customerId }, billId: id });
    toast.success('The bill is on hold.');
    setHolding(false);
    setSide('items');
    bill.clear();
  };

  const count = lines.length;
  const heldButton = (props: ButtonProps) => waiting > 0 && <Button variant="outline" leftIcon={ListRestart} onClick={() => setChoosing(true)} {...props}>Held Bills ({waiting})</Button>;
  return (
    <>
      <div className="flex min-h-0 flex-1">
        <div className={side === 'items' ? 'flex min-w-0 flex-1 flex-col' : 'hidden min-w-0 flex-1 flex-col lg:flex'}>
          <ItemPicker start={start} onPick={bill.add} />
          {count > 0 && (
            <div className="border-t border-line bg-surface p-3 lg:hidden">
              <Button size="lg" fullWidth className="tabular-nums" onClick={() => setSide('bill')}>View Bill ({count}){data && ` · ${format(data.total)}`}</Button>
            </div>
          )}
          {count === 0 && waiting > 0 && <div className="border-t border-line bg-surface p-3 lg:hidden">{heldButton({ size: 'lg', fullWidth: true })}</div>}
        </div>
        <BillPanel bill={bill} quote={quote} tax={start.tax} ready={ready} onPay={pay} onCustomer={chooseCustomer} onHold={canHold ? hold : undefined} held={heldButton({ size: 'sm' })} onBack={() => setSide('items')} className={side === 'bill' ? 'flex' : 'hidden lg:flex'} />
      </div>
      {paying && data && <PaymentDialog total={data.total} busy={checkout.isPending} onPay={save} onClose={() => setPaying(false)} />}
      {asking && <CustomerPicker onChoose={bill.setCustomer} onClose={() => setAsking(false)} />}
      {holding && <HoldDialog name={customer?.name ?? ''} onHold={saveHeld} onClose={() => setHolding(false)} />}
      {choosing && (
        <HeldBillsDialog
          sessionId={sessionId} onClose={() => setChoosing(false)}
          onResume={(held) => {
            bill.load(held);
            setChoosing(false);
            setSide('bill');
          }}
        />
      )}
      {done && <SaleDoneDialog sale={done} onClose={() => setDone(null)} />}
    </>
  );
}
