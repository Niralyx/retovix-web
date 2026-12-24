import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/fields';
import { SectionLoader } from '@/components/ui/loader';
import { toast } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import type { BillingCycle } from '../data/options';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { OrganizationPageFrame } from '../components/OrganizationPageFrame';
import { SubscriptionBadge } from '../components/SubscriptionBadge';
import { organizationKeys, organizationService } from '../services/organization.service';
import type { Organization, Plan } from '../types/organization.types';
import { formatDay, formatMinor } from '../utils/format';

export function OrganizationBillingPage() {
  const { organizationId } = useParams();
  const organizations = useQuery({ queryKey: organizationKeys.list, queryFn: ({ signal }) => organizationService.list(signal) });
  const plans = useQuery({ queryKey: organizationKeys.plans, queryFn: ({ signal }) => organizationService.plans(signal) });
  const organization = organizations.data?.find((o) => o.tenantId === organizationId);
  const failed = organizations.error ?? plans.error;

  return (
    <OrganizationPageFrame>
      <Link to={ROUTES.organizations} className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
        <ArrowLeft aria-hidden className="size-4" /> My organizations
      </Link>
      {failed ? (
        <Alert variant="error" className="mt-4"
          action={<Button size="sm" variant="outline" onClick={() => void Promise.all([organizations.refetch(), plans.refetch()])}>Try again</Button>}>
          {getErrorMessage(failed)}
        </Alert>
      ) : !organizations.data || !plans.data ? (
        <SectionLoader />
      ) : !organization ? (
        <Alert variant="error" className="mt-4">This organization could not be found.</Alert>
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
  const change = useMutation({
    mutationFn: (plan: Plan) => organizationService.changePlan(tenantId, { plan: plan.code, billing }),
    onSuccess: async (saved) => {
      await client.invalidateQueries({ queryKey: organizationKeys.list });
      toast.success(`${name} is now on ${saved.planName}, billed ${saved.billing}.`);
    },
  });

  return (
    <section className="mt-4 rounded-md border border-line bg-surface p-5 sm:p-8">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-xl font-bold text-foreground sm:text-2xl">Plan and billing</h1>
        <SubscriptionBadge subscription={current} />
      </div>
      <p className="mt-1 text-sm text-muted">{name}</p>
      <p className="mt-4 text-sm text-foreground">
        {current.perPeriodMinor === 0
          ? 'This plan is free.'
          : `${formatMinor(current.perPeriodMinor, current.currency)} + tax per ${current.billing === 'yearly' ? 'year' : 'month'} for ${current.locations} location${current.locations === 1 ? '' : 's'}.`}
        {current.status === 'trialing' && current.trialEndsAt && ` Your free trial runs until ${formatDay(current.trialEndsAt)}.`}
      </p>
      {current.status === 'trial_ended' && (
        <Alert variant="warning" className="mt-4">Your free trial has ended. Contact us to continue, or switch to the Free plan.</Alert>
      )}
      {change.error && <Alert variant="error" className="mt-4">{getErrorMessage(change.error)}</Alert>}

      <div className="mt-6">
        <Switch label="Bill yearly" value={billing === 'yearly'} onChange={(yearly) => setBilling(yearly ? 'yearly' : 'monthly')} />
      </div>
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {plans.map((plan) => {
          const isCurrent = plan.code === current.plan && (billing === current.billing || plan.monthlyMinor === 0);
          return (
            <li key={plan.code}
              className={cn('flex flex-col gap-3 rounded-md border p-4', isCurrent ? 'border-primary bg-primary-subtle/50' : 'border-line')}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-foreground">{plan.name}</h2>
                {isCurrent && <Badge variant="primary" size="sm">Current plan</Badge>}
              </div>
              <p className="text-sm text-muted">
                <span className="text-lg font-bold text-foreground">
                  {formatMinor(billing === 'yearly' ? plan.yearlyMinor : plan.monthlyMinor, plan.currency)}
                </span>{' '}
                per location and month
              </p>
              <Button variant="outline" size="sm" className="mt-auto" disabled={isCurrent || status !== 'active' || change.isPending}
                isLoading={change.isPending && change.variables.code === plan.code} onClick={() => change.mutate(plan)}
                aria-label={`Switch to ${plan.name}`}>
                Switch
              </Button>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-muted">Changing the plan is free during the trial. Tax is added to these prices.</p>
    </section>
  );
}
