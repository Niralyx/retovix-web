import { Hammer } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { appConfig } from '@/config/app.config';
import { PLANNED_PAGES } from '@/config/navigation';
import { ROUTES } from '@/config/routes';

/** For menu entries whose module does not exist yet. */
export function PlannedPage() {
  const { pathname } = useLocation();
  const page = PLANNED_PAGES.find((p) => p.to === pathname);
  const title = page?.label ?? 'This page';
  return (
    <div className="flex flex-col items-center px-4 py-20 text-center">
      <title>{`${title} · ${appConfig.name}`}</title>
      <span className="grid size-14 place-items-center rounded-md bg-banner text-primary">
        <Hammer aria-hidden className="size-6" />
      </span>
      <h1 className="mt-4 text-xl font-semibold">{title}</h1>
      <p className="mt-1 max-w-md text-sm text-muted">{page?.planned}</p>
      <p className="mt-4 max-w-md text-sm text-muted">We are still building this part. Until then you can finish the setup of your shop.</p>
      <Link to={ROUTES.gettingStarted} className="mt-5 rounded-md text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
        Go to Getting Started
      </Link>
    </div>
  );
}
