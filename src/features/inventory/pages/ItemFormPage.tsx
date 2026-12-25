import { useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { useOnboardingWizard } from '@/features/onboarding';
import { useGstSettings, useTaxRates } from '@/features/taxes/hooks/useTaxes';
import { ItemForm } from '../components/ItemForm';
import { newItem } from '../data/options';
import { useChangeItemOptions, useChangeItems, useItem, useItemOptions } from '../hooks/useItems';
import { itemsService } from '../services/items.service';
import type { ItemFormValues, ItemImage } from '../types/item.types';
import { toItemRequest, toItemValues } from '../utils/item-request';
import { shrinkImage } from '../utils/shrink-image';

async function upload(file: File) {
  const [image, thumbnail] = await Promise.all([shrinkImage(file, 1600, 0.85), shrinkImage(file, 96, 0.7)]);
  // A small picture can grow when it is written again.
  return itemsService.addImage(image && image.size < file.size ? image : file, thumbnail);
}

/** Adds an item, or changes the one in the address. */
export function ItemFormPage() {
  const { itemId = null } = useParams();
  return <ItemEditor key={itemId} itemId={itemId} />;
}

function ItemEditor({ itemId }: { itemId: string | null }) {
  const navigate = useNavigate();
  const state = useLocation().state as { list?: string } | null;
  const setup = useOnboardingWizard();
  const gst = useGstSettings();
  const taxes = useTaxRates();
  const options = useItemOptions();
  const item = useItem(itemId);
  const items = useChangeItems();
  const lists = useChangeItemOptions();
  /** Saving again after an error does not upload the same pictures twice. */
  const uploaded = useRef(new Map<File, Promise<string>>());
  const queries = [setup, gst, taxes, options, item];
  const title = itemId ? 'Edit Item' : 'New Item';
  const data = setup.data && gst.data && taxes.data && options.data && (!itemId || item.data)
    && { setup: setup.data, options: options.data, taxes: gst.data.registered ? taxes.data : null, item: item.data };

  const idOf = (image: ItemImage) => {
    if (!(image instanceof File)) return Promise.resolve(image.id);
    const known = uploaded.current.get(image);
    if (known) return known;
    const id = upload(image);
    uploaded.current.set(image, id);
    id.catch(() => uploaded.current.delete(image));
    return id;
  };
  /** Back to the same search, filter and page. */
  const toList = () => void navigate({ pathname: ROUTES.items, search: state?.list ?? '' });
  const save = async (values: ItemFormValues) => {
    const { front, rear, others } = values.images;
    const [frontId, rearId, otherIds] = await Promise.all([front && idOf(front), rear && idOf(rear), Promise.all(others.map(idOf))]);
    const request = toItemRequest(values, { front: frontId, rear: rearId, others: otherIds });
    await items.mutateAsync(() => (itemId ? itemsService.update(itemId, request) : itemsService.add(request)));
    toast.success(`${values.name.trim()} is saved.`);
    toList();
  };

  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`${title} · ${appConfig.name}`}</title>
      <AsyncView data={data} isLoading={queries.some((query) => query.isLoading)} error={queries.find((query) => query.error)?.error} onRetry={() => queries.forEach((query) => { if (query.isError) void query.refetch(); })}>
        {(ready) => (
          <ItemForm
            title={title} initial={ready.item ? toItemValues(ready.item) : newItem(ready.taxes?.rates.find((rate) => rate.isDefault)?.id ?? null)}
            currency={ready.setup.currencyTax.currency || 'INR'} options={ready.options} taxes={ready.taxes} onSave={save}
            onClose={() => (itemId || ready.setup.completed ? toList() : void navigate(ROUTES.gettingStarted))}
            onAddName={(list, name) => lists.mutateAsync(() => itemsService.addName(list, name))}
            onRemoveName={(list, id) => lists.mutateAsync(() => itemsService.removeName(list, id))}
          />
        )}
      </AsyncView>
    </div>
  );
}
