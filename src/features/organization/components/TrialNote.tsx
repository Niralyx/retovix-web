import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { ROUTES } from '@/config/routes';
import { useCurrentOrganization } from '../hooks/useCurrentOrganization';
import { formatDay } from '../utils/format';

const DAYS_BEFORE = 3;

/** For the owner: the trial ends soon, or has ended. Nothing otherwise. */
export function TrialNote() {
  const organization = useCurrentOrganization();
  if (!organization?.permissions.includes('business.manage')) return null;
  const { status, trialDaysLeft, trialEndsAt } = organization.subscription;
  const plans = <Link to={ROUTES.subscription} className="underline">See plans</Link>;
  if (status === 'trial_ended') {
    return <Alert variant="info" title="Your free trial has ended">Billing, items, stock and customers go on working. Reports, import, new invitations and new stores wait for a paid plan. {plans}</Alert>;
  }
  if (status !== 'trialing' || !trialEndsAt || trialDaysLeft > DAYS_BEFORE) return null;
  return <Alert variant="info" title={`Your free trial ends on ${formatDay(trialEndsAt)}`}>After that, reports, import, new invitations and new stores wait for a paid plan. Billing goes on working. {plans}</Alert>;
}
