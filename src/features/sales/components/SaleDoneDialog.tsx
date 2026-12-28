import { CircleCheck, Printer } from 'lucide-react';
import { useRef } from 'react';
import { Printed } from '@/components/shared/receipt';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { useMoney } from '@/features/onboarding';
import type { Sale } from '../services/sales.service';
import { Receipt } from './Receipt';

/** The bill is saved. Enter starts the next one. */
export function SaleDoneDialog({ sale, onClose }: { sale: Sale; onClose: () => void }) {
  const { format } = useMoney();
  const next = useRef<HTMLButtonElement>(null);
  return (
    <Modal open onClose={onClose} title={`Bill ${sale.number} is saved`} size="sm" initialFocus={next}>
      <div className="flex flex-col items-center gap-4 text-center">
        <CircleCheck aria-hidden className="size-12 text-success" strokeWidth={1.5} />
        <dl className="w-full divide-y divide-line rounded-md border border-line text-sm">
          <div className="flex justify-between px-4 py-3"><dt className="text-muted">Total</dt><dd className="font-semibold tabular-nums">{format(sale.total)}</dd></div>
          {sale.change > 0 && <div className="flex items-baseline justify-between px-4 py-3"><dt>Change to give back</dt><dd className="text-2xl font-semibold tabular-nums">{format(sale.change)}</dd></div>}
        </dl>
        <div className="grid w-full grid-cols-2 gap-2">
          <Button variant="outline" leftIcon={Printer} onClick={() => window.print()}>Print</Button>
          <Button ref={next} onClick={onClose}>New Bill</Button>
        </div>
      </div>
      <Printed><Receipt sale={sale} /></Printed>
    </Modal>
  );
}
