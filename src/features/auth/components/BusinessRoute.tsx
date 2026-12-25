import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { SectionLoader } from '@/components/ui/loader';
import { toast } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import { useOrganizations } from '@/features/organization/hooks/useCurrentOrganization';
import { session } from '@/services/session';

/** Shop pages need an open business. A link to another business (`?tenant=slug`) opens that one first. */
export function BusinessRoute() {
  const { search } = useLocation();
  const wanted = new URLSearchParams(search).get('tenant');
  const business = session.getBusiness();
  if (!business || (wanted && wanted !== business.slug)) return <Navigate to={ROUTES.openOrganization + search} replace />;
  return <Member id={business.id} />;
}

/** The pages wait for the permissions, so that nothing appears and disappears again. */
function Member({ id }: { id: string }) {
  const { data, error, isLoading, refetch } = useOrganizations();
  return (
    <AsyncView data={data} isLoading={isLoading} error={error} onRetry={() => void refetch()} loader={<SectionLoader />}>
      {(organizations) => (organizations.some(({ tenantId }) => tenantId === id) ? <Outlet /> : <Removed />)}
    </AsyncView>
  );
}

function Removed() {
  useEffect(() => {
    toast.error('You no longer have access to this business.');
    session.setBusiness(null);
  }, []);
  return <Navigate to={ROUTES.organizations} replace />;
}
