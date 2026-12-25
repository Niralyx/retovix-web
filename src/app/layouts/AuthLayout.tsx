import { Suspense, type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { PrintedCard, ShopBackdrop } from '@/components/layout/backdrop';
import { AppLogo } from '@/components/layout/logo';
import { SectionLoader } from '@/components/ui/loader';

/** Login, invitation and password pages: a slip from the bill printer, in the shop at night. */
export function AuthLayout({ logo, children }: { logo?: ReactNode; children?: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center overflow-hidden bg-ink px-4 pt-[9vh] pb-10 sm:pt-[14vh]">
      <ShopBackdrop />
      <PrintedCard>
        <div className="mb-5 border-b border-dashed border-control-line pb-4">{logo ?? <AppLogo />}</div>
        <Suspense fallback={<SectionLoader />}>{children ?? <Outlet />}</Suspense>
      </PrintedCard>
    </main>
  );
}
