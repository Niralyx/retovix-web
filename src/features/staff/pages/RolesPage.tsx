import { Check, Minus } from 'lucide-react';
import { PageBar } from '@/components/layout/page';
import { AsyncView } from '@/components/shared/states';
import { appConfig } from '@/config/app.config';
import { getErrorMessage } from '@/services/api-error';
import { useRoles } from '../hooks/useStaff';

/** What each role may do. The roles are fixed. */
export function RolesPage() {
  const roles = useRoles();
  return (
    <div className="flex min-h-full flex-col bg-surface">
      <title>{`Roles · ${appConfig.name}`}</title>
      <PageBar title="Roles" />
      <AsyncView data={roles.data} isLoading={roles.isLoading} error={roles.error && getErrorMessage(roles.error)} onRetry={() => void roles.refetch()}>
        {(data) => (
          <div className="flex flex-col gap-6 px-4 pt-5 pb-32 md:px-6">
            <dl className="grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
              {data.roles.map(({ code, name, description, included }) => <div key={code} className="rounded-md bg-page p-4"><dt className="text-base font-semibold">{name}</dt><dd className="mt-0.5 text-muted">{description}</dd>{!included && <dd className="mt-2 text-primary">From the Professional plan on</dd>}</div>)}
            </dl>
            {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex -- the only way to scroll this page with the keyboard */}
            <div role="region" tabIndex={0} aria-label="What each role may do" className="relative scrollbar-slim overflow-x-auto rounded-md border border-line focus-visible:outline-2 focus-visible:outline-focus">
              <table className="w-full text-sm">
                <thead className="border-b border-line text-xs text-muted">
                  <tr>
                    <th scope="col" className="min-w-40 px-4 py-3 text-start font-medium">Permission</th>
                    {data.roles.map(({ code, name }) => <th key={code} scope="col" className="px-3 py-3 text-center font-medium">{name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {data.permissions.map((permission) => (
                    <tr key={permission.code} className="border-b border-line last:border-b-0">
                      <th scope="row" className="px-4 py-2.5 text-start font-normal">{permission.name}</th>
                      {data.roles.map(({ code, permissions }) => {
                        const allowed = permissions.includes(permission.code);
                        const Mark = allowed ? Check : Minus;
                        return <td key={code} className="px-3 py-2.5"><Mark aria-hidden className={allowed ? 'mx-auto size-4 text-success' : 'mx-auto size-4 text-muted'} /><span className="sr-only">{allowed ? 'Yes' : 'No'}</span></td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </AsyncView>
    </div>
  );
}
