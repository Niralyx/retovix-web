import { Lock } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { useCurrentOrganization } from '../hooks/useCurrentOrganization';
import type { PlanFeature } from '../types/organization.types';

const TEXT: Record<Extract<PlanFeature, 'reports' | 'imports'>, { title: string; description: string }> = {
  reports: { title: 'Reports are part of the Standard plan', description: 'See your sales, profit, best-selling items, cashiers, stock value, tax, account statements, cash flow and balance sheet for any days.' },
  imports: { title: 'Import is part of the Standard plan', description: 'Bring in many items or stock at once from an Excel or CSV file. You can still add them one by one.' },
};

const ENDED: Record<keyof typeof TEXT, string> = {
  reports: 'Reports open again with a paid plan. Nothing of them is lost.',
  imports: 'Import works again with a paid plan. You can still add items and stock one by one.',
};

/** Pages that not every plan has, or that wait for a paid plan after the trial. Use inside BusinessRoute, which has the plan loaded. */
export function PlanRoute({ feature }: { feature: keyof typeof TEXT }) {
  const organization = useCurrentOrganization();
  const navigate = useNavigate();
  if (organization?.subscription.features.includes(feature)) return <Outlet />;
  const ended = organization?.subscription.status === 'trial_ended';
  const { title, description } = ended ? { title: 'Your free trial has ended', description: `${ENDED[feature]} Billing, items and stock go on working.` } : TEXT[feature];
  const owner = organization?.permissions.includes('business.manage');
  return (
    <div className="min-h-full bg-surface p-4 md:p-6">
      <EmptyState
        icon={Lock} title={title} description={owner ? description : `${description} Ask the owner of the business to change the plan.`}
        {...(owner && { action: <Button onClick={() => void navigate(ROUTES.subscription)}>See Plans</Button> })}
      />
    </div>
  );
}
