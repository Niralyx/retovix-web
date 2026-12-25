import type { Permission } from '@/config/permissions';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';

/** What the person may do in the open business. Nothing until it is loaded. The server checks again. */
export function usePermission() {
  const granted = useCurrentOrganization()?.permissions;
  return { can: (permission: Permission) => granted?.includes(permission) ?? false };
}
