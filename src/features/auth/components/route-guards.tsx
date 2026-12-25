import { RotateCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { StatusIllustration } from '@/components/shared/states/StatusIllustration';
import { Button } from '@/components/ui/button';
import type { Permission } from '@/config/permissions';
import { ROUTES } from '@/config/routes';
import { useAuth } from '../hooks/auth-context';
import { usePermission } from '../hooks/usePermission';
import { safePath } from '../utils/safe-path';

interface GuardProps {
  /** Page loader while the session is restored. */
  loader?: ReactNode;
  /** Error state with a retry button. */
  error?: (retry: () => void) => ReactNode;
  loginPath?: string;
}

const defaultError = (retry: () => void, loginPath: string) => (
  <div
    role="alert"
    className="relative grid min-h-dvh w-full place-items-center overflow-hidden bg-page p-4 sm:p-6"
  >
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
    <div className="relative z-10 flex w-full max-w-[400px] flex-col items-center rounded-md border border-line bg-surface p-6 text-center">
      <StatusIllustration kind="serverDown" className="h-28 w-auto sm:h-32" />
      <p className="mt-4 rounded-md border border-danger/25 bg-primary-subtle px-2.5 py-0.5 font-mono text-xs font-semibold tracking-wider text-primary">
        CONNECTION ERROR
      </p>
      <h1 className="mt-3 text-xl font-semibold text-foreground sm:text-2xl">Could not reach the server.</h1>
      <p className="mt-2 text-sm text-muted">
        Make sure the Retovix API server is running and your connection is active, then try again.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button leftIcon={RotateCw} onClick={retry}>
          Try again
        </Button>
        <a
          href={loginPath}
          className="inline-flex h-control items-center justify-center rounded-md border border-control-line bg-surface px-4 text-sm font-medium text-foreground hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Go to sign in
        </a>
      </div>
    </div>
  </div>
);

const defaultForbidden = (
  <div role="alert" className="grid min-h-full w-full place-items-center bg-page p-6 py-12">
    <div className="flex w-full max-w-md flex-col items-center rounded-md border border-line bg-surface p-6 text-center sm:p-8">
      <StatusIllustration kind="forbidden" />
      <p className="mt-4 rounded-md border border-danger/25 bg-primary-subtle px-2.5 py-0.5 font-mono text-xs font-semibold tracking-wider text-primary">
        ERROR 403
      </p>
      <h1 className="mt-3 text-xl font-semibold text-foreground sm:text-2xl">No access</h1>
      <p className="mt-2 text-sm text-muted">
        You do not have permission to see this page. Ask the owner of the business if you need it.
      </p>
    </div>
  </div>
);

/** Signed-in people only. */
export function ProtectedRoute({ loader = null, error, loginPath = ROUTES.login }: GuardProps) {
  const { status, retry } = useAuth();
  const { pathname, search, hash } = useLocation();
  if (status === 'loading') return loader;
  if (status === 'error') return error ? error(retry) : defaultError(retry, loginPath);
  if (status === 'signedOut') {
    return <Navigate to={loginPath} replace state={{ from: pathname + search + hash }} />;
  }
  return <Outlet />;
}

/** Login and register: signed-in people go back to where they came from. */
export function GuestRoute({ loader = null, signedInPath }: Pick<GuardProps, 'loader'> & { signedInPath?: (search: string) => string }) {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return loader;
  if (status === 'signedIn') {
    const state = location.state as { from?: unknown } | null;
    const from = safePath(state?.from);
    // Home needs a business, so it is not a page to go back to.
    return <Navigate to={from === '/' ? (signedInPath?.(location.search) ?? from) : from} replace />;
  }
  return <Outlet />;
}

interface PermissionRouteProps {
  permission: Permission;
  forbidden?: ReactNode;
}

/** Use inside BusinessRoute, which has the permissions loaded. */
export function PermissionRoute(props: PermissionRouteProps) {
  const { permission, forbidden = defaultForbidden } = props;
  return usePermission().can(permission) ? <Outlet /> : forbidden;
}
