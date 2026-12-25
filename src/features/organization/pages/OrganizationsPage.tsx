import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Copy, Plus } from 'lucide-react';
import { useState } from 'react';
import { generatePath, Link, Navigate } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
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
import { formatDay, initialsOf } from '../utils/format';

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
  const { data: organizations, error, refetch } = useQuery({
    queryKey: organizationKeys.list,
    queryFn: ({ signal }) => organizationService.list(signal),
    meta: { quiet: true },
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

  return (
    <OrganizationPageFrame title={user?.name ? `Welcome, ${user.name}` : 'My organizations'} description="Which shop do you want to open?">
      {error && !organizations && (
        <Alert variant="error" action={<Button size="sm" variant="outline" onClick={() => void refetch()}>Try again</Button>}>{getErrorMessage(error)}</Alert>
      )}
      {!error && !organizations && <div className="rounded-md border border-line bg-surface"><SectionLoader /></div>}
      <ul className="flex flex-col gap-4">
        {organizations?.map((org) => (
          <li key={org.id}><Shop organization={org} isOpening={openingId === org.tenantId} disabled={openingId !== null} onOpen={() => void handleOpen(org)} /></li>
        ))}
      </ul>
      {organizations && (
        <Link to={ROUTES.setupBusiness} className="mt-4 flex items-center justify-center gap-2 rounded-md border border-dashed border-control-line px-4 py-4 text-sm font-medium text-primary hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
          <Plus aria-hidden className="size-4" />Create a new organization
        </Link>
      )}
    </OrganizationPageFrame>
  );
}

function Shop({ organization: { orgId, tenantId, name, state, country, role, status, isDefault, subscription, permissions, createdAt, dashboardUrl }, isOpening, disabled, onOpen }: { organization: Organization; isOpening: boolean; disabled: boolean; onOpen: () => void }) {
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Dashboard URL copied');
    } catch {
      toast.error('Copy failed');
    }
  };
  return (
    <article className="rounded-md border border-line bg-surface">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-md bg-primary-subtle text-xl font-semibold text-primary">{initialsOf(name)}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold break-words">{name}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>{role}</span>
            <SubscriptionBadge subscription={subscription} />
            {isDefault && <Badge size="sm">Default</Badge>}
            {STATUS_TEXT[status] && <Badge variant="warning" size="sm">{STATUS_TEXT[status]}</Badge>}
          </div>
        </div>
        {dashboardUrl && <Button rightIcon={ArrowRight} isLoading={isOpening} disabled={disabled && !isOpening} onClick={onOpen} aria-label={`Open shop ${name}`}>Open shop</Button>}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 border-t border-dashed border-line px-5 py-3 text-xs text-muted">
        <span>ID {orgId}</span>
        <span>{[state, countryName(country)].filter(Boolean).join(', ')}</span>
        <span>Since {formatDay(createdAt)}</span>
        {dashboardUrl && (
          <span className="flex min-w-0 items-center gap-1">
            <a href={dashboardUrl} className="break-all text-primary hover:underline">{dashboardUrl}</a>
            <IconButton icon={Copy} size="sm" label={`Copy URL for ${name}`} onClick={() => void copy(dashboardUrl)} />
          </span>
        )}
        {status === 'active' && permissions.includes('business.manage') && (
          <Link to={generatePath(ROUTES.billing, { organizationId: tenantId })} className="rounded-md text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-focus sm:ms-auto" aria-label={`Plan and billing of ${name}`}>Plan and billing</Link>
        )}
      </div>
    </article>
  );
}
