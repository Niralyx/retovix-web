import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, generatePath } from 'react-router-dom';
import { Form, FormActions, FormField } from '@/components/form';
import { CurrencyInput, Input, Textarea } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import { useMoney } from '@/features/onboarding';
import { useChangeRegisters } from '../hooks/useRegisters';
import { registersService, type Register, type Session } from '../services/registers.service';

export function OpenRegisterDialog({ register: { id, name }, onClose }: { register: Register; onClose: () => void }) {
  const navigate = useNavigate();
  const change = useChangeRegisters<Session>();
  const { currency } = useMoney();
  const form = useForm<{ openingCash: number | null }>({ defaultValues: { openingCash: null } });
  return (
    <Modal open onClose={onClose} title={`Open ${name}`} description="Count the cash in the drawer before the first bill." busy={change.isPending}>
      <Form
        form={form}
        onSubmit={async ({ openingCash }) => {
          const session = await change.mutateAsync(() => registersService.open(id, openingCash ?? 0));
          toast.success(`${name} is open.`);
          void navigate(generatePath(ROUTES.posSession, { sessionId: session.id }));
        }}
      >
        <FormField
          control={form.control} name="openingCash" rules={{ validate: (value) => value !== null || 'Enter the cash in the drawer, or 0' }}
          render={(field) => <CurrencyInput {...field} label="Opening Cash" currency={currency} min={0} hideStepper required />}
        />
        <FormActions submitLabel="Open Register" onCancel={onClose} />
      </Form>
    </Modal>
  );
}

export function CashMoveDialog({ sessionId, type, onClose }: { sessionId: string; type: 'in' | 'out'; onClose: () => void }) {
  const change = useChangeRegisters<Session>();
  const { currency } = useMoney();
  /** Saving again after a lost answer does not move the cash twice. */
  const [requestId] = useState(() => crypto.randomUUID());
  const form = useForm<{ amount: number | null; reason: string }>({ defaultValues: { amount: null, reason: '' } });
  const title = type === 'in' ? 'Cash In' : 'Cash Out';
  return (
    <Modal open onClose={onClose} title={title} description={type === 'in' ? 'Cash you put into the drawer, such as more change.' : 'Cash you take out of the drawer, such as for an expense or the bank.'} busy={change.isPending}>
      <Form
        form={form}
        onSubmit={async ({ amount, reason }) => {
          await change.mutateAsync(() => registersService.moveCash(sessionId, { type, amount: amount ?? 0, reason: reason.trim() }, requestId));
          toast.success(`${title} is saved.`);
          onClose();
        }}
      >
        <FormField control={form.control} name="amount" rules={{ validate: (value) => Boolean(value) || 'Enter the amount' }} render={(field) => <CurrencyInput {...field} label="Amount" currency={currency} min={0} hideStepper required />} />
        <FormField control={form.control} name="reason" rules={{ validate: (value) => Boolean(value.trim()) || 'Write down the reason' }} render={(field) => <Input {...field} label="Reason" placeholder="e.g. Tea for the staff" maxLength={200} required />} />
        <FormActions submitLabel="Save" onCancel={onClose} />
      </Form>
    </Modal>
  );
}

/** Does not tell what is expected: the cashier counts first. */
export function CloseRegisterDialog({ session: { id, register }, onClose }: { session: Session; onClose: () => void }) {
  const change = useChangeRegisters<Session>();
  const { currency } = useMoney();
  const form = useForm<{ countedCash: number | null; note: string }>({ defaultValues: { countedCash: null, note: '' } });
  return (
    <Modal open onClose={onClose} title={`Close ${register}`} description="Count all the cash in the drawer. After closing you see what was expected, and the difference. A closed session cannot be changed." busy={change.isPending}>
      <Form
        form={form}
        onSubmit={async ({ countedCash, note }) => {
          await change.mutateAsync(() => registersService.close(id, { countedCash: countedCash ?? 0, note: note.trim() }));
          toast.success(`${register} is closed.`);
          onClose();
        }}
      >
        <FormField
          control={form.control} name="countedCash" rules={{ validate: (value) => value !== null || 'Enter the counted cash, or 0' }}
          render={(field) => <CurrencyInput {...field} label="Counted Cash" currency={currency} min={0} hideStepper required />}
        />
        <FormField control={form.control} name="note" render={(field) => <Textarea {...field} label="Note" placeholder="e.g. Why the cash is short or over" maxLength={500} />} />
        <FormActions submitLabel="Close Register" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
