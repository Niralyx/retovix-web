import { generatePath, Navigate } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { session } from '@/services/session';

/** The plan has a page of its own, because it also works while no business is open. */
export function SubscriptionRedirect() {
  const id = session.getBusiness()?.id;
  return <Navigate to={id ? generatePath(ROUTES.billing, { organizationId: id }) : ROUTES.organizations} replace />;
}
