import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { PageLoader } from '@/components/ui/loader';
import { ROUTES } from '@/config/routes';
import { useOpenOrganization } from '../hooks/useOpenOrganization';
import { organizationKeys, organizationService } from '../services/organization.service';

/** First page after signing in: none leads to the setup, a single one opens, more are listed. */
export function OpenOrganizationPage() {
  const open = useOpenOrganization();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);
  const { data, error } = useQuery({ queryKey: organizationKeys.list, queryFn: ({ signal }) => organizationService.list(signal) });
  const only = data?.length === 1 && data[0]?.status === 'active' ? data[0] : undefined;

  useEffect(() => {
    if (!only || started.current) return;
    started.current = true;
    open(only).catch(() => setFailed(true));
  }, [only, open]);

  if (data?.length === 0) return <Navigate to={ROUTES.setupBusiness} replace />;
  // The list also shows what went wrong.
  if (error || failed || (data && !only)) return <Navigate to={ROUTES.organizations} replace />;
  return <PageLoader />;
}
