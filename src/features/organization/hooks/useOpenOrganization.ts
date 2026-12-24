import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { session } from '@/services/session';
import { organizationKeys, organizationService } from '../services/organization.service';

interface Openable {
  tenantId: string;
  dashboardUrl: string | null;
  /** Unknown for a new business, which has everything to do. */
  onboardingCompleted?: boolean;
}

/** Chooses the business on the server, then opens its dashboard, or the checklist until the setup is done. */
export function useOpenOrganization() {
  const navigate = useNavigate();
  const client = useQueryClient();
  return useCallback(
    async ({ tenantId, dashboardUrl, onboardingCompleted }: Openable) => {
      const { accessToken, tenant } = await organizationService.open(tenantId);
      session.setToken(accessToken);
      session.setBusiness(tenant);
      // Data of the business before must never show in this one.
      client.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== organizationKeys.list[0] });
      const page = onboardingCompleted ? ROUTES.home : ROUTES.gettingStarted;
      await navigate(dashboardUrl ? page + new URL(dashboardUrl).search : page, { replace: true });
    },
    [navigate, client],
  );
}
