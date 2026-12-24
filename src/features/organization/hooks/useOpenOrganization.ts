import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelectTenant } from '@/features/onboarding';

interface Openable {
  tenantId: string;
  dashboardUrl: string | null;
}

/** Chooses the business on the server, then opens its dashboard inside this app. */
export function useOpenOrganization() {
  const navigate = useNavigate();
  const { mutateAsync: select } = useSelectTenant();
  return useCallback(
    async ({ tenantId, dashboardUrl }: Openable) => {
      await select(tenantId);
      await navigate(dashboardUrl ? `/${new URL(dashboardUrl).search}` : '/', { replace: true });
    },
    [navigate, select],
  );
}
