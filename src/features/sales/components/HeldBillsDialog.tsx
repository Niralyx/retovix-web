import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Button, IconButton } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useMoney } from '@/features/onboarding';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { useDeleteHeldBill, useHeldBills, useResumeBill } from '../hooks/useSales';
import type { HeldBill } from '../services/sales.service';

/** The bills that wait in this store. */
export function HeldBillsDialog({ sessionId, onResume, onClose }: { sessionId: string; onResume: (bill: HeldBill) => void; onClose: () => void }) {
  const { format } = useMoney();
  const confirm = useConfirm();
  const held = useHeldBills(sessionId);
  const take = useResumeBill();
  const remove = useDeleteHeldBill();
  /** Asking again after a lost answer gets the same bill. */
  const [requestId] = useState(() => crypto.randomUUID());
  const [taking, setTaking] = useState<string | null>(null);
  const resume = async (id: string) => {
    setTaking(id);
    try {
      onResume(await take.mutateAsync({ id, requestId }));
    } catch (error) {
      toast.error(getErrorMessage(error));
      setTaking(null);
    }
  };
  return (
    <Modal open onClose={onClose} title="Held bills" fullScreenOnMobile busy={taking !== null}>
      <AsyncView data={held.data} isLoading={held.isLoading} error={held.error && getErrorMessage(held.error)} onRetry={() => void held.refetch()} isEmpty={({ items }) => !items.length} empty={<EmptyState title="No bills on hold" />}>
        {({ items }) => (
          <ul className="divide-y divide-line rounded-md border border-line text-sm">
            {items.map(({ id, name, heldAt, register, cashier, itemsCount, total }) => {
              const title = name || `Bill of ${formatMoment(heldAt)}`;
              return (
                <li key={id} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
                  <div className="min-w-40 flex-1">
                    <p className="font-medium break-words">{title}</p>
                    <p className="text-xs text-muted">{itemsCount === 1 ? '1 item' : `${itemsCount} items`} · {name && `${formatMoment(heldAt)} · `}{register}, {cashier}</p>
                  </div>
                  <p className="font-semibold tabular-nums">{format(total)}</p>
                  <div className="ms-auto flex items-center gap-1">
                    <Button size="sm" isLoading={taking === id} disabled={taking !== null} aria-label={`Take back ${title}`} onClick={() => void resume(id)}>Take Back</Button>
                    <IconButton
                      icon={Trash2} size="sm" label={`Delete ${title}`} disabled={taking !== null}
                      onClick={() => void confirm({ title: 'Delete this held bill?', message: `${title}, ${format(total)}. It was not sold, so stock and cash stay as they are.`, confirmLabel: 'Delete', variant: 'danger', onConfirm: async () => { await remove.mutateAsync(id); } })}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </AsyncView>
    </Modal>
  );
}
