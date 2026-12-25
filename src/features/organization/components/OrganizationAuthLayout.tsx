import { useQuery } from '@tanstack/react-query';
import { Check, Mail } from 'lucide-react';
import type { ReactNode } from 'react';
import { PrintedCard, ShopBackdrop } from '@/components/layout/backdrop';
import { AppLogo } from '@/components/layout/logo';
import { Badge } from '@/components/ui/badge';
import { env } from '@/config/env';
import { support } from '@/config/support';
import type { BillingCycle, PlanCode } from '../data/options';
import { organizationKeys, organizationService } from '../services/organization.service';
import { formatMinor } from '../utils/format';

interface OrganizationAuthLayoutProps {
  planCode?: PlanCode | undefined;
  billing?: BillingCycle | undefined;
  children: ReactNode;
  belowCard?: ReactNode;
}

/** Sign-up and email code: why Retovix on the left, and the form as a slip in the shop on the right. */
export function OrganizationAuthLayout({ planCode = 'professional', billing = 'yearly', children, belowCard }: OrganizationAuthLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-ink text-on-ink md:flex-row">
      <aside className="flex flex-col px-5 py-6 md:w-[46%] md:px-8 md:py-10 lg:px-14">
        <a href={env.siteUrl} className="w-fit rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"><AppLogo inverted /></a>
        <div className="my-auto max-w-lg pt-6 md:py-10">
          <h1 className="text-2xl leading-tight font-semibold tracking-tight md:text-4xl">Your shop, one bill at a time.</h1>
          <p className="mt-3 text-on-ink/85 md:text-lg">Billing, stock, staff and reports in one place.</p>
          <ul className="mt-6 hidden flex-col gap-3 text-sm text-on-ink/90 md:flex">
            {['A private database for your business alone', 'Barcode billing, stock, returns and GST invoices', '15-day free trial, no credit card needed'].map((text) => (
              <li key={text} className="flex items-center gap-2.5"><Check aria-hidden className="size-4 shrink-0 text-accent" />{text}</li>
            ))}
          </ul>
          <PlanSummary planCode={planCode} billing={billing} />
        </div>
        <footer className="hidden flex-wrap items-center gap-x-6 gap-y-2 text-xs text-on-ink/80 md:flex">
          <span className="inline-flex items-center gap-2"><Mail aria-hidden className="size-4 text-accent" />{support.email}</span>
          <a href={`${env.siteUrl}/pricing`} className="hover:text-on-ink hover:underline">Plans and pricing</a>
          <span>&copy; {new Date().getFullYear()}, Retovix</span>
        </footer>
      </aside>
      <main className="relative isolate flex flex-1 flex-col items-center justify-center overflow-hidden px-4 pt-4 pb-10 md:border-s md:border-on-ink/15 md:py-10">
        <ShopBackdrop />
        <PrintedCard>{children}</PrintedCard>
        {belowCard && <div className="mt-4 rounded-md bg-ink px-4 py-2 text-center">{belowCard}</div>}
      </main>
    </div>
  );
}

function PlanSummary({ planCode, billing }: { planCode: PlanCode; billing: BillingCycle }) {
  // Without an answer only the name shows; the price is not needed to sign up.
  const { data } = useQuery({ queryKey: organizationKeys.plans, queryFn: ({ signal }) => organizationService.plans(signal) });
  const plan = data?.find((p) => p.code === planCode);
  return (
    <div className="mt-6 max-w-md rounded-md border border-on-ink/20 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-on-ink/80">Selected plan</span>
        <a href={`${env.siteUrl}/pricing`} className="text-xs font-medium text-accent hover:underline">
          Change plan
        </a>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <span className="text-base font-semibold text-on-ink">{plan?.name ?? planCode}</span>
        {planCode !== 'free' && <Badge variant="primary" size="sm">15-day free trial</Badge>}
      </div>
      {plan && (
        <p className="mt-0.5 text-xs text-on-ink/75">
          {formatMinor(billing === 'yearly' ? plan.yearlyMinor : plan.monthlyMinor, plan.currency)} per location and month
          {plan.monthlyMinor > 0 && `, billed ${billing}`}
        </p>
      )}
    </div>
  );
}
