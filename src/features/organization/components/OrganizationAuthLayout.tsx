import { useQuery } from '@tanstack/react-query';
import { Check, Mail, Phone } from 'lucide-react';
import type { ReactNode } from 'react';
import { AppLogo } from '@/components/layout/logo';
import { Badge } from '@/components/ui/badge';
import { env } from '@/config/env';
import type { BillingCycle, PlanCode } from '../data/options';
import { organizationKeys, organizationService } from '../services/organization.service';
import { formatMinor } from '../utils/format';

interface OrganizationAuthLayoutProps {
  planCode?: PlanCode | undefined;
  billing?: BillingCycle | undefined;
  children: ReactNode;
  belowCard?: ReactNode;
}

/** Split frame of the sign-up and email code pages (keeps columns side-by-side across zoom). */
export function OrganizationAuthLayout({
  planCode = 'professional',
  billing = 'yearly',
  children,
  belowCard,
}: OrganizationAuthLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex flex-1 items-center overflow-x-auto bg-foreground px-4 py-4 sm:px-6 md:py-3">
        <div className="mx-auto grid w-full max-w-[1060px] grid-cols-1 items-center gap-8 sm:min-w-[740px] sm:grid-cols-12 sm:gap-10 lg:gap-14">
          <aside className="flex flex-col justify-center text-surface sm:col-span-6">
            <a href={env.siteUrl} className="inline-block w-fit">
              <AppLogo inverted />
            </a>

            <h1 className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl lg:leading-[1.12]">
              Start your POS journey today.
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-surface/80 sm:text-base">
              Running your business is easier with Retovix POS. Manage billing, inventory, payments, and daily operations, all from one place.
            </p>

            <ul className="mt-4 space-y-2 text-sm text-surface/85">
              <li className="flex items-center gap-2.5">
                <Check aria-hidden className="size-4 shrink-0 text-primary" />
                <span>Dedicated private database provisioned in under 60 seconds</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check aria-hidden className="size-4 shrink-0 text-primary" />
                <span>Fast barcode POS, stock transfers, GST invoices &amp; custom SMTP</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check aria-hidden className="size-4 shrink-0 text-primary" />
                <span>Full 15-day free trial with zero credit card required</span>
              </li>
            </ul>

            <PlanSummary planCode={planCode} billing={billing} />

            <div className="mt-5 max-w-md border-t border-surface/15 pt-4">
              <p className="text-sm font-semibold text-surface">Need assistance?</p>
              <div className="mt-2 flex flex-wrap gap-6 text-sm text-surface/85">
                <span className="inline-flex items-center gap-2">
                  <Phone aria-hidden className="size-4 text-primary" /> 1800 102 9944
                </span>
                <span className="inline-flex items-center gap-2">
                  <Mail aria-hidden className="size-4 text-primary" /> support@retovix.com
                </span>
              </div>
            </div>
          </aside>

          <main className="flex flex-col items-center sm:col-span-6">
            <div className="w-full max-w-[420px] rounded-md border border-line bg-subtle p-6 sm:px-6 sm:py-7">
              {children}
            </div>
            {belowCard && <div className="mt-4 w-full max-w-[420px] text-center">{belowCard}</div>}
          </main>
        </div>
      </div>

      <footer className="border-t border-surface/15 bg-foreground px-4 py-2.5 sm:px-8">
        <div className="mx-auto flex w-full max-w-[1060px] flex-wrap items-center justify-between gap-2 text-xs text-surface/70">
          <div className="flex items-center gap-3">
            <a href={`${env.siteUrl}/pricing`} className="hover:text-surface hover:underline">
              Terms of service
            </a>
            <span aria-hidden className="text-surface/25">|</span>
            <a href={`${env.siteUrl}/pricing`} className="hover:text-surface hover:underline">
              Privacy Policy
            </a>
          </div>
          <span>&copy; {new Date().getFullYear()}, Retovix Technologies Pvt. Ltd.</span>
        </div>
      </footer>
    </div>
  );
}

function PlanSummary({ planCode, billing }: { planCode: PlanCode; billing: BillingCycle }) {
  // Without an answer only the name shows; the price is not needed to sign up.
  const { data } = useQuery({ queryKey: organizationKeys.plans, queryFn: ({ signal }) => organizationService.plans(signal) });
  const plan = data?.find((p) => p.code === planCode);
  return (
    <div className="mt-5 max-w-md rounded-md border border-surface/15 bg-surface/5 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wider text-surface/70 uppercase">Selected plan</span>
        <a href={`${env.siteUrl}/pricing`} className="text-xs font-medium text-primary hover:underline">
          Change plan
        </a>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <span className="text-base font-bold text-surface uppercase">{plan?.name ?? planCode}</span>
        {planCode !== 'free' && <Badge variant="primary" size="sm">15-day free trial</Badge>}
      </div>
      {plan && (
        <p className="mt-0.5 text-xs text-surface/75">
          {formatMinor(billing === 'yearly' ? plan.yearlyMinor : plan.monthlyMinor, plan.currency)} per location and month
          {plan.monthlyMinor > 0 && `, billed ${billing}`}
        </p>
      )}
    </div>
  );
}
