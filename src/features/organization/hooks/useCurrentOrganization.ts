import { useQuery } from '@tanstack/react-query';
import { session } from '@/services/session';
import { organizationKeys, organizationService } from '../services/organization.service';

export function useOrganizations() {
  return useQuery({ queryKey: organizationKeys.list, queryFn: ({ signal }) => organizationService.list(signal) });
}

/** The open business with its plan, and what the person may do there. Undefined while loading. */
export function useCurrentOrganization() {
  const { data } = useOrganizations();
  const id = session.getBusiness()?.id;
  return data?.find((organization) => organization.tenantId === id);
}
