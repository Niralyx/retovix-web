import { ArrowRight, Building2, CheckCircle2, ListChecks, ScanBarcode } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { filterNav } from '@/components/layout/navigation';
import { PageContainer, PageHeader } from '@/components/layout/page';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/loader';
import { CardSkeleton } from '@/components/ui/skeleton';
import { NAV_AREAS, pagesOf } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { useAuth, usePermission } from '@/features/auth';
import { useMyTenants, useOnboardingWizard } from '@/features/onboarding';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';

/** Owners see the setup, everyone else the pages of their role. */
export function HomePage() {
  return usePermission().can('business.manage') ? <OwnerHome /> : <StaffHome />;
}

function StaffHome() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { can } = usePermission();
  const organization = useCurrentOrganization();
  const areas = filterNav(NAV_AREAS, can).map(({ id, label, icon, items }) => ({ id, label, icon, pages: pagesOf(items).filter((page) => page.to !== ROUTES.home) })).filter(({ pages }) => pages.length > 0);
  return (
    <PageContainer>
      <PageHeader
        title={`Welcome, ${user?.name ?? ''}`} description={organization && `${organization.name} · ${organization.role}`}
        actions={can('pos.use') && <Button leftIcon={ScanBarcode} onClick={() => void navigate(ROUTES.pos)}>Start Billing</Button>}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {areas.map(({ id, label, icon: Icon, pages }) => (
          <section key={id} aria-labelledby={`${id}-title`} className="rounded-md border border-line bg-surface p-4">
            <h2 id={`${id}-title`} className="flex items-center gap-2 text-sm font-semibold"><Icon aria-hidden className="size-4 text-primary" />{label}</h2>
            <ul className="mt-2 text-sm">
              {pages.map((page) => (
                <li key={page.id}>
                  <Link to={page.to ?? ''} className="flex min-h-10 items-center rounded-md hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-focus">{page.label}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </PageContainer>
  );
}

function OwnerHome() {
  const navigate = useNavigate();
  const tenants = useMyTenants();
  const wizard = useOnboardingWizard();

  return (
    <PageContainer>
      <PageHeader
        title={wizard.data?.tenantName ?? 'Dashboard'}
        description="Complete your shop setup and start POS billing."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" leftIcon={Building2} onClick={() => void navigate(ROUTES.organizations)}>Switch organization</Button>
            <Button leftIcon={ScanBarcode} onClick={() => void navigate(ROUTES.pos)}>Start Billing</Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AsyncView
          data={wizard.data}
          isLoading={wizard.isLoading}
          error={wizard.error}
          onRetry={() => void wizard.refetch()}
          loader={<CardSkeleton />}
        >
          {(state) => {
            const pct = Math.round((state.completedSteps.length / 8) * 100);
            return (
              <section className="flex flex-col justify-between gap-4 rounded-md border border-line bg-surface p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ListChecks aria-hidden className="size-4 text-primary" />
                      <h2 className="text-base font-semibold text-foreground">{state.tenantName}</h2>
                    </div>
                    <Badge variant={state.completed ? 'success' : 'info'}>
                      {state.completed ? 'Setup complete' : `Step ${state.currentStep} of 8`}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    Set up your store, taxes, items, stock, preferences, POS register, mobile store and team.
                  </p>
                  <div className="mt-4">
                    <Progress label={`${state.completedSteps.length} of 8 steps completed`} value={pct} variant={state.completed ? 'success' : 'primary'} />
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-3">
                  <Link to={ROUTES.gettingStarted}>
                    <Button size="sm" rightIcon={ArrowRight}>
                      {state.completed ? 'Review setup' : 'Continue setup'}
                    </Button>
                  </Link>
                </div>
              </section>
            );
          }}
        </AsyncView>

        <AsyncView
          data={tenants.data}
          isLoading={tenants.isLoading}
          error={tenants.error}
          onRetry={() => void tenants.refetch()}
          loader={<CardSkeleton />}
        >
          {(overview) => (
            <section className="flex flex-col justify-between gap-4 rounded-md border border-line bg-surface p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Building2 aria-hidden className="size-4 text-primary" />
                    <h2 className="text-base font-semibold text-foreground">Assigned workspaces</h2>
                  </div>
                  <Badge variant="neutral">{overview.tenants.length} assigned</Badge>
                </div>
                <ul className="mt-3 space-y-2 text-sm">
                  {overview.tenants.slice(0, 3).map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <CheckCircle2 aria-hidden className="size-4 shrink-0 text-success" />
                        <span className="truncate font-medium text-foreground">{t.name}</span>
                      </div>
                      <span className="shrink-0 text-xs text-muted">{t.role}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <span className="text-xs text-muted">
                  Need another company? Create it in My organizations.
                </span>
                <Link to={ROUTES.organizations}>
                  <Button size="sm" variant="outline" rightIcon={ArrowRight}>
                    My organizations
                  </Button>
                </Link>
              </div>
            </section>
          )}
        </AsyncView>
      </div>
    </PageContainer>
  );
}
