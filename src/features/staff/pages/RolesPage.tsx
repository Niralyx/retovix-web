import { Check, Minus } from 'lucide-react';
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
      <header className="border-b border-line px-4 py-3 md:px-6"><h1 className="text-lg font-medium">Roles</h1></header>
      <AsyncView data={roles.data} isLoading={roles.isLoading} error={roles.error && getErrorMessage(roles.error)} onRetry={() => void roles.refetch()}>
        {(data) => (
          <div className="flex flex-col gap-6 px-4 pt-5 pb-32 md:px-6">
            <dl className="grid gap-x-8 gap-y-3 text-sm md:grid-cols-2">
              {data.roles.map(({ code, name, description }) => <div key={code}><dt className="font-medium">{name}</dt><dd className="text-muted">{description}</dd></div>)}
            </dl>
            <div role="region" aria-label="What each role may do" className="relative scrollbar-slim overflow-x-auto rounded-md border border-line focus-visible:outline-2 focus-visible:outline-focus">
              <table className="w-full text-sm">
                <thead className="border-b border-line bg-page text-xs text-muted uppercase">
                  <tr>
                    <th scope="col" className="min-w-40 px-3 py-3 text-start">Permission</th>
                    {data.roles.map(({ code, name }) => <th key={code} scope="col" className="px-3 py-3 text-center">{name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {data.permissions.map((permission) => (
                    <tr key={permission.code} className="border-b border-line last:border-b-0">
                      <th scope="row" className="px-3 py-2.5 text-start font-normal">{permission.name}</th>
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
