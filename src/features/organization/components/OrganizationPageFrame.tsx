import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ShopBackdrop } from '@/components/layout/backdrop';
import { AppLogo } from '@/components/layout/logo';
import { UserMenu } from '@/components/layout/navbar';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/features/auth';

interface OrganizationPageFrameProps {
  title: string;
  description?: ReactNode;
  /** Way back to the list of shops. */
  back?: boolean;
  children: ReactNode;
}

/** Top bar, heading in the shop at night, and the page: for signed-in people outside a shop. */
export function OrganizationPageFrame({ title, description, back, children }: OrganizationPageFrameProps) {
  const { user, signOut } = useAuth();
  return (
    <div className="flex min-h-dvh flex-col bg-page text-foreground">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to={ROUTES.organizations} className="rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"><AppLogo /></Link>
          {user && <UserMenu user={user} onSignOut={() => void signOut().catch(() => undefined)} />}
        </div>
      </header>
      <main className="flex-1">
        <div className="relative isolate overflow-hidden bg-ink text-on-ink">
          <ShopBackdrop className="object-[50%_40%] opacity-30" />
          <div className="mx-auto w-full max-w-5xl px-4 pt-8 pb-20 sm:px-6">
            {back && <Link to={ROUTES.organizations} className="mb-3 inline-flex items-center gap-1.5 rounded-md text-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"><ArrowLeft aria-hidden className="size-4" />My organizations</Link>}
            <h1 className="text-2xl font-semibold tracking-tight break-words sm:text-3xl">{title}</h1>
            {description && <p className="mt-1.5 text-on-ink/90">{description}</p>}
          </div>
        </div>
        <div className="relative mx-auto -mt-10 w-full max-w-5xl px-4 pb-12 sm:px-6">{children}</div>
      </main>
    </div>
  );
}
