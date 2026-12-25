import { MoreVertical, Pencil, Plus, Tags, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { generatePath, Navigate, useParams } from 'react-router-dom';
import { SwitchTabs } from '@/components/layout/tabs';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { DropdownMenu, type MenuItem } from '@/components/ui/dropdown-menu';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { getErrorMessage } from '@/services/api-error';
import { SetupNameDialog } from '../components/SetupNameDialog';
import { SETUP_LISTS, type SetupList } from '../data/setup-lists';
import { useChangeItemSetup, useItemSetup } from '../hooks/useItems';
import { itemsService, type NameInUse, type UnitInUse } from '../services/items.service';

const pathOf = (list: SetupList['id']) => generatePath(ROUTES.itemSetupList, { list });
const pages = SETUP_LISTS.map(({ id, title }) => ({ to: pathOf(id), label: title }));
const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Categories, units, brands and manufacturers: the lists that items choose from. */
export function ItemSetupPage() {
  const { list: id } = useParams();
  const list = SETUP_LISTS.find((other) => other.id === id);
  // The dialog of one list must not stay open in the next one.
  return list ? <SetupListPage key={list.id} list={list} /> : <Navigate to={pathOf('categories')} replace />;
}

function SetupListPage({ list }: { list: SetupList }) {
  const setup = useItemSetup();
  const [editing, setEditing] = useState<NameInUse | UnitInUse | 'new' | null>(null);
  const add = <Button leftIcon={Plus} onClick={() => setEditing('new')}>{`New ${list.noun}`}</Button>;
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${list.title} · ${appConfig.name}`}</title>
      <header className="sticky top-0 z-(--z-sticky) flex min-h-header shrink-0 flex-wrap items-center justify-between gap-x-5 gap-y-2 border-b border-line bg-surface px-4 py-2 md:px-6">
        <h1 className="sr-only">{list.title}</h1>
        <SwitchTabs label="Item Setup" pages={pages} />
        {add}
      </header>
      <AsyncView data={setup.data} isLoading={setup.isLoading} error={setup.error && getErrorMessage(setup.error)} onRetry={() => void setup.refetch()}>
        {(data) => (data[list.id].length ? <NameTable list={list} records={data[list.id]} onEdit={setEditing} />
          : <div className="p-4 md:p-6"><EmptyState icon={Tags} title={`No ${list.title.toLowerCase()} yet`} description={list.hint} action={add} /></div>)}
      </AsyncView>
      {editing && <SetupNameDialog list={list} record={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function NameTable({ list, records, onEdit }: { list: SetupList; records: (NameInUse | UnitInUse)[]; onEdit: (record: NameInUse | UnitInUse) => void }) {
  const confirm = useConfirm();
  const change = useChangeItemSetup();
  const units = list.id === 'units';
  const actions = (record: NameInUse): MenuItem[] => [
    { label: 'Edit', icon: Pencil, onSelect: () => onEdit(record) },
    ...(record.items ? [] : [{
      label: 'Delete', icon: Trash2, danger: true,
      onSelect: () => void confirm({
        title: `Delete ${record.name}?`, message: 'No item uses it.', confirmLabel: 'Delete', variant: 'danger',
        onConfirm: async () => { await change.mutateAsync(() => (list.id === 'units' ? itemsService.removeUnit(record.id) : itemsService.removeName(list.id, record.id))); },
      }),
    }]),
  ];
  return (
    <>
      <p className="border-b border-line px-4 py-2.5 text-sm text-muted md:px-6">{list.hint} What items use can be renamed, but not deleted.</p>
      <table className="w-full table-fixed text-start text-sm">
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            <th scope="col" className="px-4 py-2.5 text-start font-medium md:px-6">Name</th>
            {units && <th scope="col" className="w-28 px-2 py-2.5 text-start font-medium md:w-1/3">Counted in</th>}
            <th scope="col" className="w-16 px-2 py-2.5 text-end font-medium md:w-32">Items</th>
            <th scope="col" className="w-16"><span className="sr-only">{uiText.actions}</span></th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id} className="border-b border-line hover:bg-page">
              <td className="px-4 py-1.5 md:px-6"><button type="button" onClick={() => onEdit(record)} className={`max-w-full py-1 text-start font-medium break-words hover:underline ${focus}`}>{record.name}</button></td>
              {'decimals' in record && <td className="px-2 py-1.5 text-muted">{record.decimals ? 'Parts too' : 'Whole numbers'}</td>}
              <td className="px-2 py-1.5 text-end tabular-nums">{record.items}</td>
              <td className="py-1.5">
                <DropdownMenu
                  placement="bottom-end" items={actions(record)}
                  trigger={(props) => <button type="button" {...props} aria-label={uiText.actionsFor(record.name)} className={`grid size-control place-items-center hover:bg-subtle ${focus}`}><MoreVertical aria-hidden className="size-4" /></button>}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
