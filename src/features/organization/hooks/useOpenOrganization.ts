import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { session } from '@/services/session';
import { organizationKeys, organizationService } from '../services/organization.service';

interface Openable {
  tenantId: string;
  dashboardUrl: string | null;
}

/** Chooses the business on the server, then opens its Today page. */
export function useOpenOrganization() {
  const navigate = useNavigate();
  const client = useQueryClient();
  return useCallback(
    async ({ tenantId, dashboardUrl }: Openable) => {
      const { accessToken, tenant } = await organizationService.open(tenantId);
      session.setToken(accessToken);
      session.setBusiness(tenant);
      // Data of the business before must never show in this one.
      client.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== organizationKeys.list[0] });
      await navigate(ROUTES.home + (dashboardUrl ? new URL(dashboardUrl).search : ''), { replace: true });
    },
    [navigate, client],
  );
}
