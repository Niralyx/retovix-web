import { ArrowLeft, Home, LogIn, RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { isRouteErrorResponse, Link, useNavigate, useRouteError } from 'react-router-dom';
import { AppLogo } from '@/components/layout/logo';
import { StatusIllustration, type StatusKind } from '@/components/shared/states/StatusIllustration';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/cn';

const action = 'inline-flex h-control items-center justify-center gap-2 rounded-md px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const primary = cn(action, 'bg-primary text-on-primary hover:bg-primary-hover');
const outline = cn(action, 'border border-control-line bg-surface text-foreground hover:bg-subtle');

interface StatusViewProps {
  kind: StatusKind;
  code?: string | number;
  title: string;
  description: ReactNode;
  actions?: ReactNode;
  /** Outside the app frame: fills the whole window. */
  fullScreen?: boolean;
  role?: 'alert' | 'status';
}

/** Centered status card with custom Retovix Red & Black SVG illustration. */
export function StatusView({ kind, code, title, description, actions, fullScreen = false, role }: StatusViewProps) {
  return (
    <div
      role={role}
      className={cn(
        'relative grid w-full place-items-center overflow-hidden bg-page p-4 sm:p-6',
        fullScreen ? 'min-h-dvh' : 'min-h-full py-12',
      )}
    >
      <title>{`${title} · ${appConfig.name}`}</title>
      {fullScreen && (
        <>
          <img
            src="/images/auth-top-bg.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none fixed top-0 left-1/2 z-0 max-h-[26vh] w-full min-w-[960px] -translate-x-1/2 select-none object-cover object-top opacity-80 md:left-0 md:translate-x-0"
          />
          <img
            src="/images/auth-street-bg.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none fixed bottom-0 left-1/2 z-0 max-h-[28vh] w-full min-w-[960px] -translate-x-1/2 select-none object-cover object-bottom opacity-80 md:left-0 md:translate-x-0"
          />
        </>
      )}
      <div className="relative z-10 flex w-full max-w-[400px] flex-col items-center rounded-md border border-line bg-surface p-6 text-center">
        {fullScreen && (
          <div className="mb-3">
            <AppLogo />
          </div>
        )}
        <StatusIllustration kind={kind} className="h-28 w-auto sm:h-32" />
        {code !== undefined && (
          <p className="mt-4 rounded-md border border-danger/25 bg-primary-subtle px-2.5 py-0.5 font-mono text-xs font-semibold tracking-wider text-primary">
            ERROR {code}
          </p>
        )}
        <h1 className="mt-3 text-xl font-semibold text-balance text-foreground sm:text-2xl">{title}</h1>
        <p className="mt-2 text-sm text-pretty text-muted">{description}</p>
        {actions && <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div>}
      </div>
    </div>
  );
}

function BackButton() {
  const navigate = useNavigate();
  return (
    <Button variant="outline" leftIcon={ArrowLeft} onClick={() => void navigate(-1)}>
      Go back
    </Button>
  );
}

const homeLink = (
  <Link to={ROUTES.home} className={primary}>
    <Home aria-hidden className="size-4" />
    Go to the start page
  </Link>
);

export function NotFoundPage() {
  return (
    <StatusView
      kind="notFound"
      code="404"
      title="Page not found"
      description="The address may be wrong, or the page was moved or deleted."
      actions={<>{homeLink}<BackButton /></>}
    />
  );
}

export function ForbiddenPage() {
  return (
    <StatusView
      role="alert"
      kind="forbidden"
      code="403"
      title="No access"
      description="You do not have permission to see this page. Ask an administrator if you need it."
      actions={<>{homeLink}<BackButton /></>}
    />
  );
}

export function ServerUnreachablePage({ onRetry, loginPath = ROUTES.login }: { onRetry: () => void; loginPath?: string }) {
  return (
    <StatusView
      fullScreen
      role="alert"
      kind="serverDown"
      code="503"
      title="Could not reach the server."
      description="The Retovix API server is currently unreachable or offline. Start the server or check your connection, then try again."
      actions={
        <>
          <Button leftIcon={RotateCw} onClick={onRetry}>
            Try again
          </Button>
          <a href={loginPath} className={outline}>
            <LogIn aria-hidden className="size-4" />
            Go to sign in
          </a>
        </>
      }
    />
  );
}

/** For errorElement: whatever broke while loading or showing a page. */
export function RouteErrorPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <StatusView
        fullScreen
        kind="notFound"
        code="404"
        title="Page not found"
        description="The address may be wrong, or the page was moved or deleted."
        actions={<a href={ROUTES.home} className={primary}><Home aria-hidden className="size-4" />Go to the start page</a>}
      />
    );
  }
  if (import.meta.env.DEV) console.error(error);
  const offline = typeof navigator !== 'undefined' && !navigator.onLine;
  // A new version was deployed and an old page file is gone: a reload fixes it.
  const stale = error instanceof Error && /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(error.message);
  return (
    <StatusView
      fullScreen
      role="alert"
      kind={offline ? 'offline' : 'error'}
      code={offline ? undefined : isRouteErrorResponse(error) ? error.status : '500'}
      title={offline ? 'You are offline' : stale ? 'A new version is available' : 'Something went wrong'}
      description={
        offline
          ? 'Check your connection, then try again.'
          : stale
            ? 'Reload the page to get it.'
            : 'This page could not be shown. Try again; if it keeps happening, tell us what you did.'
      }
      actions={
        <>
          <Button leftIcon={RotateCw} onClick={() => location.reload()}>
            {stale ? 'Reload' : 'Try again'}
          </Button>
          <a href={ROUTES.home} className={outline}>
            <Home aria-hidden className="size-4" />
            Go to the start page
          </a>
        </>
      }
    />
  );
}
