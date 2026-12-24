import { ArrowLeft } from 'lucide-react';
import { Suspense, type ReactNode } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { AppLogo } from '@/components/layout/logo';
import { UserMenu } from '@/components/layout/navbar';
import { SectionLoader } from '@/components/ui/loader';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/features/auth';

interface OnboardingShellProps {
  children?: ReactNode;
  backTo?: string;
  backLabel?: string;
}

/** Focused SaaS setup frame used before entering the full shop sidebar. */
export function OnboardingShell({ children, backTo, backLabel }: OnboardingShellProps) {
  const { user, signOut } = useAuth();

  return (
    <div className="flex min-h-dvh flex-col bg-page text-foreground">
      <header className="sticky top-0 z-(--z-sticky) border-b border-line bg-surface">
        <div className="mx-auto flex h-header w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Link to={ROUTES.selectBusiness} className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
              <AppLogo />
            </Link>
            {backTo && backLabel && (
              <Link
                to={backTo}
                className="hidden items-center gap-1.5 rounded-md border border-line bg-subtle px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-control-line hover:text-foreground sm:inline-flex"
              >
                <ArrowLeft aria-hidden className="size-3.5" />
                {backLabel}
              </Link>
            )}
          </div>
          {user && (
            <UserMenu
              user={user}
              onSignOut={() => void signOut().catch(() => undefined)}
            />
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Suspense fallback={<SectionLoader />}>{children ?? <Outlet />}</Suspense>
      </main>
    </div>
  );
}
