import { ListRestart, Moon, ReceiptText, Sun, Wallet } from 'lucide-react';
import { useCallback, useState } from 'react';
import { generatePath, Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { FullscreenButton } from '@/components/layout/fullscreen';
import { AppLogo } from '@/components/layout/logo';
import { filterNav } from '@/components/layout/navigation';
import { PageContainer, PageHeader } from '@/components/layout/page';
import { SectionTabs } from '@/components/layout/tabs';
import { AsyncView, EmptyState, OfflineBanner } from '@/components/shared/states';
import { Button, IconButton, type ButtonProps } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { SELL_AREA } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { usePermission } from '@/features/auth';
import { CustomerPicker } from '@/features/customers';
import { useMoney } from '@/features/onboarding';
import { isUsable, RegistersToday, useRegisters } from '@/features/registers';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/cn';
import { ApiError, getErrorMessage } from '@/services/api-error';
import { BillPanel } from '../components/BillPanel';
import { HeldBillsDialog } from '../components/HeldBillsDialog';
import { HoldDialog } from '../components/HoldDialog';
import { ItemPicker } from '../components/ItemPicker';
import { LastBill } from '../components/LastBill';
import { PaymentPanel } from '../components/PaymentPanel';
import { SaleDoneDialog } from '../components/SaleDoneDialog';
import { useBill } from '../hooks/useBill';
import { useFunctionKey } from '../hooks/useFunctionKey';
import { useLastBill } from '../hooks/useLastBill';
import { useCheckout, useHeldBills, useHoldBill, usePosStart, useQuote } from '../hooks/useSales';
import type { PaymentRequest, PosStart, Sale } from '../services/sales.service';

/** "Billing" in the menu: straight to the open register. Without one, the cash window of the only register, or the registers to choose from. */
export function PosEntryPage() {
  const { data, error, isLoading, refetch } = useRegisters();
  if (!data) return <AsyncView data={data} isLoading={isLoading} error={error && getErrorMessage(error)} onRetry={() => void refetch()}>{() => null}</AsyncView>;
  const open = data.registers.flatMap(({ session }) => (session ? [session.id] : []));
  if (open.length === 1 && open[0]) return <Navigate to={generatePath(ROUTES.posSession, { sessionId: open[0] })} replace />;
  const usable = data.registers.filter(isUsable);
  return (
    <PageContainer className="mx-auto max-w-3xl">
      <title>{`Billing · ${appConfig.name}`}</title>
      <PageHeader title={open.length ? 'Choose a register' : 'Open a register to start billing'} {...(!open.length && usable.length > 0 && { description: 'Count the cash in the drawer once. Then you can bill until you close the register.' })} />
      <RegistersToday startWith={usable.length === 1 ? usable[0] : undefined} />
    </PageContainer>
  );
}

/** The billing screen of an open register. It fills the window, with one slim line on top. */
export function PosPage() {
  const { sessionId = '' } = useParams();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const start = usePosStart(sessionId);
  const { data, error } = start;
  const [sell] = filterNav([SELL_AREA], usePermission().can);
  const closed = error instanceof ApiError && (error.code === 'REGISTER_NOT_OPEN' || error.status === 404);
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-page">
      <title>{`Billing · ${appConfig.name}`}</title>
      <OfflineBanner />
      <header className="flex h-header shrink-0 items-center gap-3 border-b border-line bg-surface px-3 md:gap-5 md:px-4">
        <Link to={ROUTES.home} aria-label="Leave billing" className="shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"><AppLogo compact /></Link>
        <SectionTabs label="Pages of Sell" items={sell?.items ?? []} className="self-stretch max-md:hidden *:h-full" />
        <div className="flex min-w-0 items-center gap-2 md:ms-auto">
          {data && <span aria-hidden className="size-2 shrink-0 rounded-full bg-success" />}
          <div className="min-w-0 text-sm leading-tight md:text-end">
            <h1 className="truncate font-semibold">{data?.register ?? 'Billing'}</h1>
            {data && <p className="truncate text-xs text-muted">{data.branch}</p>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 max-md:ms-auto">
          <FullscreenButton size="sm" className="max-md:hidden" />
          <IconButton icon={theme === 'dark' ? Sun : Moon} size="sm" label={theme === 'dark' ? 'Switch to light look' : 'Switch to dark look'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
          {data && <Button variant="outline" size="sm" leftIcon={Wallet} onClick={() => void navigate(generatePath(ROUTES.session, { sessionId }))}>Cash &amp; Closing</Button>}
        </div>
      </header>
      <SectionTabs label="Pages of Sell" items={sell?.items ?? []} className="shrink-0 border-b border-line bg-surface px-3 md:hidden" />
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
  const last = useLastBill(sessionId);

  const { id, lines, discount, customer } = bill.bill;
  const customerId = customer?.id ?? null;
  const complete = lines.length > 0 && lines.every(({ quantity }) => quantity);
  const request = complete ? { sessionId, discount, lines: lines.map(({ item, quantity, discount: own }) => ({ variantId: item.variantId, quantity: quantity ?? 0, discount: own })) } : null;
  const quote = useQuote(request);
  const { data } = quote;
  const inStock = data?.lines.every(({ variantId, onHand }) => onHand === null || (lines.find(({ item }) => item.variantId === variantId)?.quantity ?? 0) <= onHand);
  const ready = Boolean(request && data && inStock && !quote.isFetching && !quote.isPlaceholderData && !quote.error);
  const pay = () => { if (ready) setPaying(true); };
  const backToBill = useCallback(() => setPaying(false), []);
  useFunctionKey('F9', pay);
  /** Also what is out of stock can wait. */
  const canHold = Boolean(!paying && request && data && !quote.isPlaceholderData && !quote.error);
  const hold = () => { if (canHold) setHolding(true); };
  useFunctionKey('F8', hold);
  const canSeeCustomers = usePermission().can('customer.view');
  const [asking, setAsking] = useState(false);
  const chooseCustomer = () => { if (canSeeCustomers && !paying) setAsking(true); };
  useFunctionKey('F7', chooseCustomer);

  const save = async (payments: PaymentRequest[]) => {
    if (!request || !data) return;
    try {
      const sale = await checkout.mutateAsync({ request: { ...request, customerId, payments, expectedTotal: data.total }, billId: id });
      setDone(sale);
      last.keep(sale.id);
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
  const counts = new Map(lines.map(({ item, quantity }) => [item.variantId, quantity ?? 0]));
  const heldButton = (props: ButtonProps) => waiting > 0 && <Button variant="outline" leftIcon={ListRestart} onClick={() => setChoosing(true)} {...props}>Held Bills ({waiting})</Button>;
  return (
    <>
      <div className="flex min-h-0 flex-1">
        {paying && data && <PaymentPanel total={data.total} busy={checkout.isPending} onPay={save} onClose={backToBill} />}
        <div className={cn('min-w-0 flex-1 flex-col', paying ? 'hidden' : side === 'items' ? 'flex' : 'hidden lg:flex')}>
          <ItemPicker start={start} counts={counts} paused={paying} onPick={bill.add} onLess={bill.less} />
          {count > 0 && (
            <div className="border-t border-line bg-surface p-3 lg:hidden">
              <Button size="lg" fullWidth className="tabular-nums" onClick={() => setSide('bill')}>View Bill ({count}){data && ` · ${format(data.total)}`}</Button>
            </div>
          )}
          {count === 0 && (waiting > 0 || last.id) && (
            <div className="flex gap-2 border-t border-line bg-surface p-3 lg:hidden">
              {heldButton({ size: 'lg', fullWidth: true })}
              {last.id && <Button variant="outline" size="lg" fullWidth leftIcon={ReceiptText} onClick={() => setSide('bill')}>Last Bill</Button>}
            </div>
          )}
        </div>
        <BillPanel bill={bill} quote={quote} tax={start.tax} discountLimit={start.discountLimit} ready={ready} locked={paying} onPay={pay} onCustomer={chooseCustomer} onHold={canHold ? hold : undefined} held={heldButton({ size: 'sm' })} last={last.id && !done && <LastBill id={last.id} />} onBack={() => setSide('items')} className={side === 'bill' && !paying ? 'flex' : 'hidden lg:flex'} />
      </div>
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
