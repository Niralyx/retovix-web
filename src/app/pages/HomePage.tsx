import { Link } from 'react-router-dom';
import { filterNav } from '@/components/layout/navigation';
import { PageContainer, PageHeader } from '@/components/layout/page';
import { NAV_AREAS, pagesOf, TODAY_AREA } from '@/config/navigation';
import { usePermission } from '@/features/auth';
import { SetupSteps } from '@/features/onboarding/components/SetupSteps';
import { LowStockToday } from '@/features/inventory/components/LowStockToday';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { TrialNote } from '@/features/organization/components/TrialNote';
import { RegistersToday } from '@/features/registers/components/RegistersToday';
import { useRegisters } from '@/features/registers';
import { DaySlip } from '@/features/reports/components/DaySlip';
import { HeldToday } from '@/features/sales/components/HeldToday';
import { formatIso, todayIso } from '@/utils/date';

/** The day of the shop: which counters are open, what waits, what is next, and the sales so far. */
export function HomePage() {
  const { can } = usePermission();
  const organization = useCurrentOrganization();
  const sells = can('pos.use');
  const sees = can('report.view') && organization?.subscription.features.includes('reports');
  return (
    <PageContainer className="mx-auto max-w-7xl">
      <PageHeader title="Today" description={[formatIso(todayIso(), 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), organization?.name].filter(Boolean).join(' · ')} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-8">
          <TrialNote />
          {can('business.manage') && <SetupSteps />}
          {sells && <><RegistersToday /><Waiting /></>}
          {can('stock.manage') && <LowStockToday />}
          {!sells && <Pages />}
        </div>
        {sees && <DaySlip />}
      </div>
    </PageContainer>
  );
}

/** All bills on hold of the first open counter's store. */
function Waiting() {
  const open = useRegisters().data?.registers.find(({ session }) => session)?.session;
  return open ? <HeldToday sessionId={open.id} /> : null;
}

/** For people who do not sell: the pages of their role. */
function Pages() {
  const pages = pagesOf(filterNav(NAV_AREAS, usePermission().can).filter(({ id }) => id !== TODAY_AREA.id).flatMap(({ items }) => items));
  return (
    <section aria-labelledby="pages">
      <h2 id="pages" className="text-lg font-semibold">Your pages</h2>
      <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface">
        {pages.map(({ id, label, to = '' }) => (
          <li key={id}><Link to={to} className="flex min-h-12 items-center px-4 text-sm font-medium hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus">{label}</Link></li>
        ))}
      </ul>
    </section>
  );
}
