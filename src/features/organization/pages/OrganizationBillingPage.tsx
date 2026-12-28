import { Check } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/fields';
import { SectionLoader } from '@/components/ui/loader';
import { toast } from '@/components/ui/toast';
import type { BillingCycle } from '../data/options';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { AskForPlanDialog } from '../components/AskForPlanDialog';
import { OrganizationPageFrame } from '../components/OrganizationPageFrame';
import { SubscriptionBadge } from '../components/SubscriptionBadge';
import { organizationKeys, organizationService } from '../services/organization.service';
import type { Organization, Plan } from '../types/organization.types';
import { formatDay, formatMinor } from '../utils/format';
import { planPoints } from '../utils/plan-points';

export function OrganizationBillingPage() {
  const { organizationId } = useParams();
  const organizations = useQuery({ queryKey: organizationKeys.list, queryFn: ({ signal }) => organizationService.list(signal) });
  const plans = useQuery({ queryKey: organizationKeys.plans, queryFn: ({ signal }) => organizationService.plans(signal) });
  const organization = organizations.data?.find((o) => o.tenantId === organizationId);
  const failed = organizations.error ?? plans.error;

  return (
    <OrganizationPageFrame title="Plan and billing" description={organization?.name} back>
      {failed ? (
        <Alert variant="error"
          action={<Button size="sm" variant="outline" onClick={() => void Promise.all([organizations.refetch(), plans.refetch()])}>Try again</Button>}>
          {getErrorMessage(failed)}
        </Alert>
      ) : !organizations.data || !plans.data ? (
        <SectionLoader />
      ) : !organization ? (
        <Alert variant="error">This organization could not be found.</Alert>
      ) : (
        <PlanChooser organization={organization} plans={plans.data} />
      )}
    </OrganizationPageFrame>
  );
}

function PlanChooser({ organization, plans }: { organization: Organization; plans: Plan[] }) {
  const client = useQueryClient();
  const { subscription: current, tenantId, name, status } = organization;
  const [billing, setBilling] = useState<BillingCycle>(current.billing);
  const [wanted, setWanted] = useState<Plan | null>(null);
  const { request } = current;
  const isPaid = current.status === 'active' && current.plan !== 'free';
  const cancel = useMutation({ mutationFn: () => organizationService.cancelPlanRequest(tenantId), onSuccess: () => client.invalidateQueries({ queryKey: organizationKeys.list }) });
  const change = useMutation({
    mutationFn: (plan: Plan) => organizationService.changePlan(tenantId, { plan: plan.code, billing }),
    onSuccess: async (saved) => {
      await client.invalidateQueries({ queryKey: organizationKeys.list });
      toast.success(`${name} is now on ${saved.planName}, billed ${saved.billing}.`);
    },
  });

  return (
    <section className="rounded-md border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SubscriptionBadge subscription={current} />
        <Switch label="Bill yearly" value={billing === 'yearly'} onChange={(yearly) => setBilling(yearly ? 'yearly' : 'monthly')} />
      </div>
      <p className="mt-4 text-base">
        {current.perPeriodMinor === 0
          ? 'This plan is free.'
          : `${formatMinor(current.perPeriodMinor, current.currency)} + tax per ${current.billing === 'yearly' ? 'year' : 'month'} for ${current.locations} location${current.locations === 1 ? '' : 's'}.`}
        {current.status === 'trialing' && current.trialEndsAt && ` Your free trial runs until ${formatDay(current.trialEndsAt)}.`}
      </p>
      {current.status === 'trial_ended' && (
        <Alert variant="info" title="Your free trial has ended" className="mt-4">
          Billing, items, stock and customers go on working. Reports, import, new invitations and new stores wait for a paid plan. Ask for a plan below, or switch to Free.
        </Alert>
      )}
      {request && (
        <Alert variant="success" title={`You asked for ${request.planName}${request.plan === 'free' ? '' : `, billed ${request.billing}`}`} className="mt-4"
          action={<Button size="sm" variant="outline" isLoading={cancel.isPending} onClick={() => cancel.mutate()}>Cancel Request</Button>}>
          {`Sent on ${formatDay(request.at)}. We write or call you. Until then nothing changes.`}
        </Alert>
      )}
      {cancel.error && <Alert variant="error" className="mt-4">{getErrorMessage(cancel.error)}</Alert>}
      {change.error && <Alert variant="error" className="mt-4">{getErrorMessage(change.error)}</Alert>}

      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => {
          const isCurrent = plan.code === current.plan && (billing === current.billing || plan.monthlyMinor === 0);
          const costs = plan.monthlyMinor > 0;
          const isAsked = request?.plan === plan.code && (request.billing === billing || !costs);
          // In the trial every plan can be tried. To keep one, or once money is involved, our team arranges it.
          const asks = costs ? isPaid ? !isCurrent : isCurrent || current.trialUsed : isPaid;
          return (
            <li key={plan.code}
              className={cn('flex flex-col gap-3 rounded-md border p-4', isCurrent ? 'border-primary bg-primary-subtle' : 'border-line')}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-foreground">{plan.name}</h2>
                {isCurrent && <Badge variant="primary" size="sm">Current plan</Badge>}
              </div>
              <p className="text-sm text-muted">
                <span className="block text-2xl font-semibold text-foreground tabular-nums">
                  {formatMinor(billing === 'yearly' ? plan.yearlyMinor : plan.monthlyMinor, plan.currency)}
                </span>{' '}
                per location and month
              </p>
              <ul className="flex flex-col gap-1.5 text-sm">
                {planPoints(plan).map((point) => <li key={point} className="flex items-start gap-2"><Check aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />{point}</li>)}
              </ul>
              {asks ? (
                <Button variant={isCurrent ? 'primary' : 'outline'} size="sm" className="mt-auto" disabled={isAsked || status !== 'active'} onClick={() => setWanted(plan)} aria-label={isAsked ? `Asked for ${plan.name}` : `Ask for ${plan.name}`}>
                  {isAsked ? 'Asked' : 'Ask for This Plan'}
                </Button>
              ) : (
                <Button variant="outline" size="sm" className="mt-auto" disabled={isCurrent || status !== 'active' || change.isPending}
                  isLoading={change.isPending && change.variables.code === plan.code} onClick={() => change.mutate(plan)}
                  aria-label={`Switch to ${plan.name}`}>
                  Switch
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-muted">Changing the plan is free during the trial. You can download your data on every plan. Tax is added to these prices.</p>
      {wanted && <AskForPlanDialog organization={organization} plan={wanted} billing={billing} onClose={() => setWanted(null)} />}
    </section>
  );
}
