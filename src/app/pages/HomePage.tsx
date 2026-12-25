import { ArrowRight, ListChecks, ScanBarcode } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { filterNav } from '@/components/layout/navigation';
import { PageContainer, PageHeader } from '@/components/layout/page';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/loader';
import { CardSkeleton } from '@/components/ui/skeleton';
import { NAV_AREAS, pagesOf } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { useAuth, usePermission } from '@/features/auth';
import { CHECKLIST, useOnboardingWizard } from '@/features/onboarding';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { SalesToday } from '@/features/reports/components/SalesToday';

/** Owners see the setup and their sales, everyone else the pages of their role. */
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
  const organization = useCurrentOrganization();
  return (
    <PageContainer>
      <PageHeader
        title={organization?.name ?? 'Dashboard'}
        actions={<Button leftIcon={ScanBarcode} onClick={() => void navigate(ROUTES.pos)}>Start Billing</Button>}
      />
      <SetupCard />
      <SalesToday />
    </PageContainer>
  );
}

/** Until every step of the setup is done or skipped. */
function SetupCard() {
  const navigate = useNavigate();
  const wizard = useOnboardingWizard();
  if (wizard.data?.completed) return null;
  return (
    <AsyncView data={wizard.data} isLoading={wizard.isLoading} error={wizard.error} onRetry={() => void wizard.refetch()} loader={<CardSkeleton />}>
      {({ completedSteps }) => {
        const done = completedSteps.length;
        return (
          <section aria-labelledby="setup" className="flex flex-wrap items-center gap-4 rounded-md border border-line bg-surface p-5">
            <div className="min-w-64 flex-1">
              <h2 id="setup" className="flex items-center gap-2 text-base font-semibold"><ListChecks aria-hidden className="size-4 text-primary" />Finish setting up your shop</h2>
              <p className="mt-1 text-sm text-muted">{done} of {CHECKLIST.length} steps completed</p>
              <div className="mt-3 max-w-md"><Progress label="Setup" value={Math.round((done / CHECKLIST.length) * 100)} /></div>
            </div>
            <Button variant="outline" rightIcon={ArrowRight} onClick={() => void navigate(ROUTES.gettingStarted)}>Continue setup</Button>
          </section>
        );
      }}
    </AsyncView>
  );
}
