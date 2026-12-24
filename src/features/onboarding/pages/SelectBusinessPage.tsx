import { ArrowRight, Building2, MailCheck, Store } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageContainer, PageHeader } from '@/components/layout/page';
import { AsyncView, EmptyState } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/fields';
import { CardSkeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import { getErrorMessage } from '@/services/api-error';
import { useAcceptInvitation, useMyTenants, useSelectTenant } from '../hooks/useOnboarding';
import type { TenantMembership, TenantStatus } from '../types/onboarding.types';

const STATUS_META: Record<TenantStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'info' | 'neutral' }> = {
  active: { label: 'Active', variant: 'success' },
  provisioning: { label: 'Provisioning', variant: 'info' },
  pending_approval: { label: 'Pending setup', variant: 'warning' },
  provisioning_failed: { label: 'Setup delayed', variant: 'danger' },
  suspended: { label: 'Suspended', variant: 'danger' },
  archived: { label: 'Archived', variant: 'neutral' },
};

export function SelectBusinessPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const tenantsQuery = useMyTenants();
  const selectTenant = useSelectTenant();
  const acceptInvite = useAcceptInvitation();

  const handleOpen = async (tenant: TenantMembership, destination: string) => {
    setBusyId(tenant.tenantId);
    try {
      await selectTenant.mutateAsync(tenant.tenantId);
      await navigate(destination);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleAcceptInvite = async (token: string, id: string) => {
    setBusyId(id);
    try {
      const { tenant } = await acceptInvite.mutateAsync(token);
      toast.success(`Joined ${tenant.name}`);
      await selectTenant.mutateAsync(tenant.tenantId);
      await navigate(tenant.onboardingCompleted ? ROUTES.home : ROUTES.onboarding);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Select a business"
        description="Open a workspace provisioned for your company or accept a pending team invitation."
      />

      <AsyncView
        data={tenantsQuery.data}
        isLoading={tenantsQuery.isLoading}
        error={tenantsQuery.error}
        onRetry={() => void tenantsQuery.refetch()}
        loader={
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <CardSkeleton />
            <CardSkeleton />
          </div>
        }
      >
        {(overview) => {
          const query = search.trim().toLowerCase();
          const filtered = query
            ? overview.tenants.filter(
                (t) =>
                  t.name.toLowerCase().includes(query) ||
                  t.slug.toLowerCase().includes(query) ||
                  t.businessTypeLabel.toLowerCase().includes(query),
              )
            : overview.tenants;

          return (
            <div className="flex flex-col gap-6">
              {overview.pendingInvitations.length > 0 && (
                <section aria-label="Pending invitations" className="flex flex-col gap-3">
                  <h2 className="text-sm font-semibold text-foreground">Pending invitations</h2>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {overview.pendingInvitations.map((invite) => (
                      <div
                        key={invite.id}
                        className="flex flex-col justify-between gap-4 rounded-md border border-line bg-surface p-4 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <MailCheck aria-hidden className="size-4 shrink-0 text-primary" />
                            <p className="truncate text-sm font-semibold text-foreground">{invite.tenantName}</p>
                            <Badge variant="info" size="sm">{invite.role}</Badge>
                          </div>
                          <p className="mt-1 text-xs text-muted">
                            {invite.branchName} &middot; Invited by {invite.invitedBy}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          isLoading={busyId === invite.id}
                          onClick={() => void handleAcceptInvite(invite.token, invite.id)}
                        >
                          Accept &amp; join
                        </Button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {overview.tenants.length === 0 ? (
                <EmptyState
                  icon={Store}
                  title="No workspace assigned yet"
                  description="Retovix provisions business workspaces after onboarding with our team. Accept an email invitation or contact Retovix support once your shop is ready."
                />
              ) : (
                <section aria-label="Your businesses" className="flex flex-col gap-4">
                  {overview.tenants.length > 3 && (
                    <div className="max-w-sm">
                      <SearchInput
                        label="Filter businesses"
                        hideLabel
                        placeholder="Search by shop name or slug..."
                        value={search}
                        onSearch={setSearch}
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {filtered.map((tenant) => {
                      const meta = STATUS_META[tenant.status];
                      const isActive = tenant.status === 'active';
                      const isSetupState = ['provisioning', 'pending_approval', 'provisioning_failed'].includes(tenant.status);

                      return (
                        <article
                          key={tenant.id}
                          className="flex flex-col justify-between gap-4 rounded-md border border-line bg-surface p-5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <Building2 aria-hidden className="size-4 shrink-0 text-primary" />
                                <h2 className="truncate text-base font-semibold text-foreground">{tenant.name}</h2>
                              </div>
                              <p className="mt-1 font-mono text-xs text-muted">{tenant.slug}</p>
                            </div>
                            <Badge variant={meta.variant}>{meta.label}</Badge>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                            <Badge variant="neutral" size="sm">{tenant.role}</Badge>
                            <span>{tenant.businessTypeLabel}</span>
                            <span>&middot;</span>
                            <span>{tenant.branchesCount} {tenant.branchesCount === 1 ? 'branch' : 'branches'}</span>
                            <span>&middot;</span>
                            <span>{tenant.currency}</span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                            <span className="text-xs text-muted">
                              {isActive
                                ? tenant.onboardingCompleted
                                  ? 'Onboarding complete'
                                  : `Shop setup: step ${tenant.onboardingStep || 1} of 8`
                                : meta.label}
                            </span>
                            <div className="flex flex-wrap gap-2">
                              {isActive && !tenant.onboardingCompleted && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    isLoading={busyId === tenant.tenantId}
                                    onClick={() => void handleOpen(tenant, ROUTES.home)}
                                  >
                                    Dashboard
                                  </Button>
                                  <Button
                                    size="sm"
                                    rightIcon={ArrowRight}
                                    isLoading={busyId === tenant.tenantId}
                                    onClick={() => void handleOpen(tenant, ROUTES.onboarding)}
                                  >
                                    Continue setup
                                  </Button>
                                </>
                              )}
                              {isActive && tenant.onboardingCompleted && (
                                <Button
                                  size="sm"
                                  rightIcon={ArrowRight}
                                  isLoading={busyId === tenant.tenantId}
                                  onClick={() => void handleOpen(tenant, ROUTES.home)}
                                >
                                  Open workspace
                                </Button>
                              )}
                              {isSetupState && (
                                <Button size="sm" variant="outline" disabled>
                                  {tenant.status === 'provisioning_failed' ? 'Contact support' : 'Provisioning...'}
                                </Button>
                              )}
                              {(tenant.status === 'suspended' || tenant.status === 'archived') && (
                                <Button size="sm" variant="outline" disabled>
                                  Access paused
                                </Button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          );
        }}
      </AsyncView>
    </PageContainer>
  );
}
