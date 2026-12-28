import { Lock } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { useCurrentOrganization } from '../hooks/useCurrentOrganization';
import type { PlanFeature } from '../types/organization.types';

const TEXT: Record<Extract<PlanFeature, 'reports' | 'imports'>, { title: string; description: string }> = {
  reports: { title: 'Reports are part of the Standard plan', description: 'See your sales, best-selling items and tax for any days.' },
  imports: { title: 'Import is part of the Standard plan', description: 'Bring in many items or stock at once from an Excel or CSV file. You can still add them one by one.' },
};

/** Pages that not every plan has. Use inside BusinessRoute, which has the plan loaded. */
export function PlanRoute({ feature }: { feature: keyof typeof TEXT }) {
  const organization = useCurrentOrganization();
  const navigate = useNavigate();
  if (organization?.subscription.features.includes(feature)) return <Outlet />;
  const { title, description } = TEXT[feature];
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
