import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Building2, Check, Copy, Plus } from 'lucide-react';
import { useState } from 'react';
import { generatePath, Link, Navigate } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SectionLoader } from '@/components/ui/loader';
import { toast } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/features/auth';
import { countryName } from '@/lib/locations';
import { getErrorMessage } from '@/services/api-error';
import { OrganizationPageFrame } from '../components/OrganizationPageFrame';
import { SubscriptionBadge } from '../components/SubscriptionBadge';
import { useOpenOrganization } from '../hooks/useOpenOrganization';
import { organizationKeys, organizationService } from '../services/organization.service';
import type { Organization, OrganizationStatus } from '../types/organization.types';
import { formatDay } from '../utils/format';

const STATUS_TEXT: Partial<Record<OrganizationStatus, string>> = {
  provisioning: 'Being set up',
  provisioning_failed: 'Setup failed',
  suspended: 'Suspended',
  archived: 'Closed',
};

export function OrganizationsPage() {
  const { user } = useAuth();
  const open = useOpenOrganization();
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { data: organizations, error, refetch } = useQuery({
    queryKey: organizationKeys.list,
    queryFn: ({ signal }) => organizationService.list(signal),
    refetchInterval: ({ state }) => (state.data?.some((o) => o.status === 'provisioning') ? 2000 : false),
  });

  if (organizations?.length === 0) return <Navigate to={ROUTES.setupBusiness} replace />;

  const handleOpen = async (organization: Organization) => {
    setOpeningId(organization.tenantId);
    try {
      await open(organization);
    } catch (e) {
      toast.error(getErrorMessage(e));
      setOpeningId(null);
    }
  };

  const handleCopy = async (url: string, id: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      toast.success('Dashboard URL copied');
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      toast.error('Copy failed');
    }
  };

  return (
    <OrganizationPageFrame>
        <section className="rounded-md border border-line bg-surface p-6 sm:p-8">
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">
            Welcome {user?.name},
          </h1>
          <div className="mt-2 h-0.5 w-10 bg-primary" />

          <p className="mt-4 border-b border-line pb-4 text-sm text-muted">
            Open an organization below to launch its POS dashboard.
          </p>

          {error && !organizations && (
            <Alert variant="error" className="mt-5" action={<Button size="sm" variant="outline" onClick={() => void refetch()}>Try again</Button>}>
              {getErrorMessage(error)}
            </Alert>
          )}
          {!error && !organizations && <SectionLoader />}
          <div className="mt-5 space-y-4">
            {organizations?.map((org) => {
              const url = org.dashboardUrl;
              return (
              <article
                key={org.id}
                className="relative overflow-hidden rounded-md border border-line bg-surface p-5"
              >
                {org.isDefault && (
                  <span className="inline-block rounded-md bg-success px-2 py-0.5 text-[10px] font-bold tracking-wider text-surface uppercase">
                    DEFAULT
                  </span>
                )}

                <div className="mt-2 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-4">
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-md border border-line bg-page">
                      <Building2 aria-hidden className="size-7 text-foreground" />
                    </div>

                    <div className="min-w-0 space-y-1 text-xs text-muted">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-foreground">{org.name}</h2>
                        <SubscriptionBadge subscription={org.subscription} />
                        {STATUS_TEXT[org.status] && <Badge variant="warning" size="sm">{STATUS_TEXT[org.status]}</Badge>}
                      </div>
                      <p>Organization created on: <span className="font-medium text-foreground">{formatDay(org.createdAt)}</span></p>
                      <p>Organization ID: <span className="font-mono font-medium text-foreground">{org.orgId}</span></p>
                      <p>State: <span className="font-medium text-foreground">{org.state}</span></p>
                      <p>Country: <span className="font-medium text-foreground">{countryName(org.country)}</span></p>
                      {url && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span>Dashboard URL:</span>
                          <a
                            href={url}
                            className="font-mono font-medium text-primary underline break-all"
                          >
                            {url}
                          </a>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleCopy(url, org.id)}
                            aria-label={`Copy URL for ${org.name}`}
                          >
                            {copiedId === org.id ? (
                              <Check aria-hidden className="size-3.5 text-success" />
                            ) : (
                              <Copy aria-hidden className="size-3.5" />
                            )}
                          </Button>
                        </div>
                      )}
                      <p className="pt-0.5 text-foreground">
                        Your role: <span className="font-semibold">{org.role}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    {url && (
                      <Button variant="outline" rightIcon={ArrowRight} isLoading={openingId === org.tenantId} disabled={openingId !== null && openingId !== org.tenantId}
                        onClick={() => void handleOpen(org)} aria-label={`Go to ${org.name}`}>
                        Go to Organization
                      </Button>
                    )}
                    {org.status === 'active' && org.permissions.includes('business.manage') && (
                      <Link to={generatePath(ROUTES.billing, { organizationId: org.tenantId })} className="text-xs font-medium text-primary hover:underline"
                        aria-label={`Plan and billing of ${org.name}`}>
                        Plan and billing
                      </Link>
                    )}
                  </div>
                </div>
              </article>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-line pt-4 text-sm text-muted">
            <span>Would you like to</span>
            <Link
              to={ROUTES.setupBusiness}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              <Plus aria-hidden className="size-3.5" />
              create a new organization
            </Link>
            <span>?</span>
          </div>
        </section>
    </OrganizationPageFrame>
  );
}
