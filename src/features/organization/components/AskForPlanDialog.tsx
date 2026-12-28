import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Form, FormActions, FormField } from '@/components/form';
import { PhoneInput, phoneRule, Textarea } from '@/components/ui/fields';
import { Modal } from '@/components/ui/modal';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth';
import type { BillingCycle } from '../data/options';
import { organizationKeys, organizationService } from '../services/organization.service';
import type { Organization, Plan } from '../types/organization.types';
import { formatMinor } from '../utils/format';

interface AskForPlanDialogProps {
  organization: Organization;
  plan: Plan;
  billing: BillingCycle;
  onClose: () => void;
}

/** Sends the wish to our team. Nothing is charged: payment is agreed on afterwards. */
export function AskForPlanDialog({ organization: { tenantId, subscription }, plan, billing, onClose }: AskForPlanDialogProps) {
  const client = useQueryClient();
  const { user } = useAuth();
  const form = useForm({ defaultValues: { phone: user?.phone ?? '', note: '' } });
  const ask = useMutation({
    mutationFn: ({ phone, note }: { phone: string; note: string }) => organizationService.askForPlan(tenantId, { plan: plan.code, billing, phone: phone || '', note: note.trim() }),
    onSuccess: () => client.invalidateQueries({ queryKey: organizationKeys.list }),
  });
  const yearly = billing === 'yearly';
  const { locations } = subscription;
  const price = (yearly ? plan.yearlyMinor * 12 : plan.monthlyMinor) * locations;
  return (
    <Modal open onClose={onClose} busy={ask.isPending} title={`Ask for ${plan.name}`} fullScreenOnMobile>
      <Form
        form={form}
        onSubmit={async (values) => {
          await ask.mutateAsync(values);
          toast.success('Your request is sent.');
          onClose();
        }}
      >
        {price > 0 && (
          <div>
            <p className="text-2xl font-semibold tabular-nums">{formatMinor(price, plan.currency)} + tax</p>
            <p className="text-sm text-muted">{`per ${yearly ? 'year' : 'month'} for ${locations} location${locations === 1 ? '' : 's'}`}</p>
          </div>
        )}
        <p className="text-sm">We write to {user?.email ?? 'you'} or call you{price > 0 ? ', and agree on the payment. Until then nothing changes and nothing is charged.' : ' before we change your plan. Until then nothing changes.'}</p>
        <FormField control={form.control} name="phone" rules={{ validate: phoneRule() }} render={(field) => <PhoneInput {...field} label="Phone" optionalText="optional" defaultCountry="IN" />} />
        <FormField control={form.control} name="note" render={(field) => <Textarea {...field} label="Message" optionalText="optional" placeholder="e.g. Please call after 4 pm" maxLength={500} rows={3} />} />
        <FormActions submitLabel="Send Request" onCancel={onClose} />
      </Form>
    </Modal>
  );
}
