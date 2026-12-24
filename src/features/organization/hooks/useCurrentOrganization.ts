import { useQuery } from '@tanstack/react-query';
import { session } from '@/services/session';
import { organizationKeys, organizationService } from '../services/organization.service';

/** The open business with its plan. Undefined while loading. */
export function useCurrentOrganization() {
  const { data } = useQuery({ queryKey: organizationKeys.list, queryFn: ({ signal }) => organizationService.list(signal) });
  const id = session.getBusiness()?.id;
  return data?.find((organization) => organization.tenantId === id);
}
