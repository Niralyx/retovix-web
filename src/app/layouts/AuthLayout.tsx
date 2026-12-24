import { Suspense, type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { AppLogo } from '@/components/layout/logo';
import { SectionLoader } from '@/components/ui/loader';

/** Login, register and reset pages framed by top cloud/POS accents and bottom retail streetscape. */
export function AuthLayout({ logo, children }: { logo?: ReactNode; children?: ReactNode }) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-start overflow-x-hidden bg-page px-4 pt-[11vh] pb-10 sm:px-6 sm:pt-[14vh]">
      <img
        src="/images/auth-top-bg.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-1/2 z-0 max-h-[26vh] w-full min-w-[960px] -translate-x-1/2 select-none object-cover object-top md:left-0 md:translate-x-0"
      />
      <img
        src="/images/auth-street-bg.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 left-1/2 z-0 max-h-[28vh] w-full min-w-[960px] -translate-x-1/2 select-none object-cover object-bottom md:left-0 md:translate-x-0"
      />
      <div className="relative z-10 w-full max-w-[390px] rounded-md border border-line bg-surface p-6">
        <div className="mb-3">{logo ?? <AppLogo />}</div>
        <Suspense fallback={<SectionLoader />}>{children ?? <Outlet />}</Suspense>
      </div>
    </main>
  );
}
