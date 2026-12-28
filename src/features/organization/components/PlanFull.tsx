import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { ROUTES } from '@/config/routes';
import { useCurrentOrganization } from '../hooks/useCurrentOrganization';

/** The plan has no room for one more. Only the owner can change it. */
export function PlanFull({ text }: { text: string }) {
  const owner = useCurrentOrganization()?.permissions.includes('business.manage');
  return <Alert variant="info">{text} {owner ? <Link to={ROUTES.subscription} className="underline">See larger plans</Link> : 'Ask the owner of the business to change the plan.'}</Alert>;
}
