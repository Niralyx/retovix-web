import { CircleCheck, CircleOff, MoreVertical, Pencil, Plus } from 'lucide-react';
import { generatePath, Link, useNavigate } from 'react-router-dom';
import { PageBar } from '@/components/layout/page';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, type MenuItem } from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { PlanFull } from '@/features/organization/components/PlanFull';
import { addressLines } from '@/features/organization/utils/format';
import { getErrorMessage } from '@/services/api-error';
import { oneMoreText, priceText, storesFullText } from '../components/price-text';
import { useChangeStores, useStores } from '../hooks/useStores';
import { storesService, type Store, type Stores } from '../services/stores.service';

const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** The places where the business sells and keeps stock. */
export function StoresPage() {
  const stores = useStores();
  const navigate = useNavigate();
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Stores · ${appConfig.name}`}</title>
      <PageBar title="Stores"><Button leftIcon={Plus} onClick={() => void navigate(ROUTES.newStore)}>New Store</Button></PageBar>
      <AsyncView data={stores.data} isLoading={stores.isLoading} error={stores.error && getErrorMessage(stores.error)} onRetry={() => void stores.refetch()}>
        {(data) => <StoreList data={data} />}
      </AsyncView>
    </div>
  );
}

function StoreList({ data: { stores, price } }: { data: Stores }) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const change = useChangeStores();
  const open = stores.filter(({ active }) => active).length;
  const full = storesFullText(price, open);

  const run = async (action: () => Promise<Stores>) => {
    try {
      await change.mutateAsync(action);
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error });
    }
  };
  const close = ({ id, name, itemsInStock }: Store) => void confirm({
    title: `Close ${name}?`, confirmLabel: 'Close Store', variant: 'danger',
    message: [
      'Nobody can bill there any more. Its bills, stock and reports stay, and you can open it again.',
      itemsInStock > 0 && `${itemsInStock} ${itemsInStock === 1 ? 'item still has' : 'items still have'} stock there.`,
      price.oneLessMinor !== price.nowMinor && `Your plan will be ${priceText(price.oneLessMinor, price)}.`,
    ].filter(Boolean).join(' '),
    onConfirm: async () => { await run(() => storesService.close(id)); toast.success(`${name} is closed.`); },
  });
  const reopen = ({ id, name }: Store) => void confirm({
    title: `Open ${name} again?`, confirmLabel: 'Open Store', message: oneMoreText(price) ?? 'It can sell again at once.',
    onConfirm: async () => { await run(() => storesService.open(id, price.oneMoreMinor)); toast.success(`${name} is open again.`); },
  });
  const actions = (store: Store): MenuItem[] => [
    { label: 'Edit', icon: Pencil, onSelect: () => void navigate(generatePath(ROUTES.store, { storeId: store.id })) },
    ...(!store.active ? full ? [] : [{ label: 'Open again', icon: CircleCheck, onSelect: () => reopen(store) }] : open > 1 ? [{ label: 'Close store', icon: CircleOff, danger: true, onSelect: () => close(store) }] : []),
  ];
  return (
    <>
      <p className="border-b border-line px-4 py-2.5 text-sm text-muted md:px-6">
        {`${open} open ${open === 1 ? 'store' : 'stores'} on the ${price.planName} plan: ${priceText(price.nowMinor, price)}.`} <Link to={ROUTES.subscription} className={`text-primary underline ${focus}`}>See the plan</Link>
      </p>
      {full && <div className="px-4 py-3 md:px-6"><PlanFull text={full} /></div>}
      <ul className="divide-y divide-line border-b border-line">
        {stores.map((store) => {
          const { id, name, code, phone, active, taxNumber, wrongGstin } = store;
          return (
            <li key={id} className="flex items-start gap-3 px-4 py-4 text-sm hover:bg-page md:px-6">
              <div className="grid min-w-0 flex-1 gap-x-6 gap-y-1 md:grid-cols-[1fr_1.5fr_1fr]">
                <div>
                  <p className="flex flex-wrap items-center gap-2"><Link to={generatePath(ROUTES.store, { storeId: id })} className={`min-w-0 text-base font-semibold break-words hover:underline ${focus}`}>{name}</Link>{!active && <Badge>Closed</Badge>}</p>
                  <p className="text-muted">Code {code}</p>
                </div>
                <div className="break-words">{addressLines(store).map((line) => <p key={line}>{line}</p>)}</div>
                <div className="text-muted">
                  {phone && <p>{phone}</p>}
                  {taxNumber && <p>GSTIN {taxNumber}</p>}
                  {wrongGstin && <p className="text-danger">Its GSTIN is for another state. Edit the store and enter the right one.</p>}
                </div>
              </div>
              <DropdownMenu
                placement="bottom-end" items={actions(store)}
                trigger={(props) => <button type="button" {...props} aria-label={uiText.actionsFor(name)} className={`grid size-control shrink-0 place-items-center hover:bg-subtle ${focus}`}><MoreVertical aria-hidden className="size-4" /></button>}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}
