import { ChevronDown, CircleCheck, CircleOff, MoreVertical, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { generatePath, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, type MenuItem } from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { getErrorMessage } from '@/services/api-error';
import { DefaultTaxDialog } from '../components/DefaultTaxDialog';
import { TaxHeader } from '../components/TaxesLayout';
import { useChangeTaxRates, useTaxRates } from '../hooks/useTaxes';
import { taxesService, type TaxRate, type TaxRates } from '../services/taxes.service';

const FILTERS = [
  { id: 'active', title: 'Active taxes', empty: 'There are no active taxes', shows: (rate: TaxRate) => rate.active },
  { id: 'inactive', title: 'Inactive taxes', empty: 'There are no inactive taxes', shows: (rate: TaxRate) => !rate.active },
  { id: 'all', title: 'All taxes', empty: 'There are no taxes', shows: () => true },
] as const;
const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const square = `grid size-control shrink-0 place-items-center hover:bg-subtle ${focus}`;

export function TaxRatesPage() {
  const taxes = useTaxRates();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filter = FILTERS.find(({ id }) => id === params.get('show')) ?? FILTERS[0];
  const askDefault = params.has('default');
  const set = (name: string, value: string | null) =>
    setParams((old) => {
      if (value) old.set(name, value);
      else old.delete(name);
      return old;
    }, { replace: true });

  return (
    <>
      <title>{`Tax Rates · ${appConfig.name}`}</title>
      <TaxHeader
        actions={
          <>
            <Button leftIcon={Plus} onClick={() => void navigate(ROUTES.newTaxRate)}>New Tax</Button>
            <DropdownMenu
              placement="bottom-end"
              items={[{ label: 'Set default tax', icon: Star, onSelect: () => set('default', '1') }]}
              trigger={(props) => <button type="button" {...props} aria-label="More" className={`${square} border border-control-line`}><MoreVertical aria-hidden className="size-4" /></button>}
            />
          </>
        }
      >
        <h1 className="sr-only">{filter.title}</h1>
        <DropdownMenu
          items={FILTERS.map(({ id, title }) => ({ label: title, onSelect: () => set('show', id === 'active' ? null : id) }))}
          trigger={(props) => (
            <button type="button" {...props} aria-label={`Show: ${filter.title}`} className={`flex min-h-10 items-center gap-1.5 text-lg font-semibold ${focus}`}>
              {filter.title}<ChevronDown aria-hidden className="size-4 text-primary" />
            </button>
          )}
        />
      </TaxHeader>
      <AsyncView data={taxes.data} isLoading={taxes.isLoading} error={taxes.error} onRetry={() => void taxes.refetch()}>
        {(data) => (
          <>
            <RateTable taxes={data} shows={filter.shows} empty={filter.empty} />
            {askDefault && <DefaultTaxDialog taxes={data} onClose={() => set('default', null)} />}
          </>
        )}
      </AsyncView>
    </>
  );
}

function RateTable({ taxes, shows, empty }: { taxes: TaxRates; shows: (rate: TaxRate) => boolean; empty: string }) {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const change = useChangeTaxRates();
  const rates = taxes.rates.filter(shows);
  const run = (action: () => Promise<TaxRates>, done: string) =>
    change.mutate(action, { onSuccess: () => void toast.success(done), onError: (error) => void toast.error(getErrorMessage(error)) });

  const actions = (rate: TaxRate): MenuItem[] => {
    const { id, name, active, isDefault } = rate;
    return [
      { label: 'Edit', icon: Pencil, onSelect: () => void navigate(generatePath(ROUTES.taxRate, { taxRateId: id })) },
      ...(active && !isDefault ? [{ label: 'Set as default', icon: Star, onSelect: () => run(() => taxesService.saveDefault({ taxRateId: id, pricesIncludeTax: taxes.pricesIncludeTax }), `${name} is the default tax.`) }] : []),
      // The default tax has to be changed first.
      ...(isDefault ? [] : [
        active
          ? { label: 'Mark as inactive', icon: CircleOff, onSelect: () => run(() => taxesService.change(id, { active: false }), `${name} is inactive.`) }
          : { label: 'Mark as active', icon: CircleCheck, onSelect: () => run(() => taxesService.change(id, { active: true }), `${name} is active.`) },
        {
          label: 'Delete', icon: Trash2, danger: true,
          onSelect: () => void confirm({
            title: `Delete ${name}?`, message: 'It can no longer be chosen for items.', confirmLabel: 'Delete', variant: 'danger',
            onConfirm: async () => { await change.mutateAsync(() => taxesService.remove(id)); },
          }),
        },
      ]),
    ];
  };

  return (
    <table className="w-full table-fixed text-start text-sm">
      <thead className="border-b border-line text-xs text-muted">
        <tr>
          <th scope="col" className="px-4 py-2.5 text-start font-medium md:px-6">Tax name</th>
          <th scope="col" className="w-24 px-2 py-2.5 text-start font-medium md:w-2/5">Rate (%)</th>
          <th scope="col" className="w-16"><span className="sr-only">{uiText.actions}</span></th>
        </tr>
      </thead>
      <tbody>
        {rates.map((rate) => (
          <tr key={rate.id} className="border-b border-line hover:bg-page">
            <td className="px-4 py-2.5 md:px-6">
              <span className="flex flex-wrap items-center gap-2">
                <Link to={generatePath(ROUTES.taxRate, { taxRateId: rate.id })} className={`min-w-0 break-words font-medium hover:underline ${focus}`}>{rate.name}</Link>
                {rate.isDefault && <Badge variant="info">Default</Badge>}
                {!rate.active && <Badge>Inactive</Badge>}
              </span>
            </td>
            <td className="px-2 py-2.5 text-lg font-semibold tabular-nums">{rate.ratePercent}</td>
            <td className="py-1.5">
              <DropdownMenu
                placement="bottom-end" items={actions(rate)}
                trigger={(props) => <button type="button" {...props} aria-label={uiText.actionsFor(rate.name)} className={square}><MoreVertical aria-hidden className="size-4" /></button>}
              />
            </td>
          </tr>
        ))}
        {rates.length === 0 && <tr><td colSpan={3} className="px-4 py-24 text-center text-base text-muted">{empty}</td></tr>}
      </tbody>
    </table>
  );
}
