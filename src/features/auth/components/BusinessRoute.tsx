import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { session } from '@/services/session';

/** Shop pages need an open business. A link to another business (`?tenant=slug`) opens that one first. */
export function BusinessRoute() {
  const { search } = useLocation();
  const wanted = new URLSearchParams(search).get('tenant');
  const business = session.getBusiness();
  if (!business || (wanted && wanted !== business.slug)) return <Navigate to={ROUTES.openOrganization + search} replace />;
  return <Outlet />;
}
