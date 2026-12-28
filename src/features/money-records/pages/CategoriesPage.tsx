import { CircleCheck, CircleOff, MoreVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { PageBar } from '@/components/layout/page';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { DropdownMenu, type MenuItem } from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { uiText } from '@/constants/ui-text';
import { getErrorMessage } from '@/services/api-error';
import { CategoryDialog } from '../components/CategoryDialog';
import { useChangeRecords, useCategories } from '../hooks/useRecords';
import { useRecordKind } from '../hooks/useRecordKind';
import type { MoneyCategory } from '../services/money-records.service';

const cell = 'px-3 py-3 text-start align-top';

/** The usual ones are there from the start. */
export function CategoriesPage() {
  const { one } = useRecordKind();
  const categories = useCategories();
  const [editing, setEditing] = useState<MoneyCategory | 'new' | null>(null);
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${one} Categories · ${appConfig.name}`}</title>
      <PageBar title={`${one} Categories`}><Button leftIcon={Plus} onClick={() => setEditing('new')}>New Category</Button></PageBar>
      <AsyncView data={categories.data} isLoading={categories.isLoading} error={categories.error && getErrorMessage(categories.error)} onRetry={() => void categories.refetch()}>
        {(all) => <CategoryTable categories={all} onEdit={setEditing} />}
      </AsyncView>
      {editing && <CategoryDialog category={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function CategoryTable({ categories, onEdit }: { categories: MoneyCategory[]; onEdit: (category: MoneyCategory) => void }) {
  const { many, service } = useRecordKind();
  const confirm = useConfirm();
  const change = useChangeRecords();
  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await change.mutateAsync(action);
      toast.success(done);
    } catch (error) {
      throw new Error(getErrorMessage(error), { cause: error });
    }
  };
  const setActive = ({ id, name, description }: MoneyCategory, active: boolean) => void confirm({
    title: active ? `Use ${name} again?` : `Stop using ${name}?`, confirmLabel: active ? 'Use Again' : 'Stop Using', message: active ? 'You can choose it again.' : 'It cannot be chosen any more. What uses it stays.',
    onConfirm: () => run(() => service.updateCategory(id, { name, description, active }), active ? `${name} is in use again.` : `${name} is not used any more.`),
  });
  const remove = ({ id, name }: MoneyCategory) => void confirm({ title: `Delete ${name}?`, message: 'Nothing uses it.', confirmLabel: 'Delete', variant: 'danger', onConfirm: () => run(() => service.removeCategory(id), `${name} is deleted.`) });
  const actions = (category: MoneyCategory): MenuItem[] => [
    { label: 'Edit', icon: Pencil, onSelect: () => onEdit(category) },
    category.active ? { label: 'Stop using', icon: CircleOff, onSelect: () => setActive(category, false) } : { label: 'Use again', icon: CircleCheck, onSelect: () => setActive(category, true) },
    ...(category.records ? [] : [{ label: 'Delete', icon: Trash2, danger: true, onSelect: () => remove(category) }]),
  ];
  return (
    <div className="@container">
      <table className="w-full text-sm">
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            <th scope="col" className={`${cell} ps-4 md:ps-6`}>Category</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Description</th><th scope="col" className="px-3 py-3 text-end">{many}</th><th scope="col" className={cell}>Status</th>
            <th scope="col" className="w-14 pe-4 md:pe-6"><span className="sr-only">{uiText.actions}</span></th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => {
            const { id, name, description, active, stock, tax, records } = category;
            const text = stock ? `${description}. They become a cost when they are sold.` : description;
            return (
              <tr key={id} className="border-b border-line hover:bg-page">
                <td className={`${cell} ps-4 md:ps-6`}><p className="font-medium break-words">{name}</p>{text && <p className="mt-0.5 text-xs text-muted @2xl:hidden">{text}</p>}</td>
                <td className={`${cell} hidden text-muted @2xl:table-cell`}>{text}</td><td className="px-3 py-3 text-end align-top tabular-nums">{records}</td>
                <td className={cell}><Badge size="sm" variant={active ? 'success' : 'neutral'}>{active ? 'Active' : 'Inactive'}</Badge></td>
                <td className="py-1.5 pe-4 text-end align-top md:pe-6">{!stock && !tax && <DropdownMenu placement="bottom-end" items={actions(category)} trigger={(props) => <IconButton {...props} icon={MoreVertical} label={uiText.actionsFor(name)} variant="ghost" />} />}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
