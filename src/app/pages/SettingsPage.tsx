import { Link } from 'react-router-dom';
import { filterNav } from '@/components/layout/navigation';
import { appConfig } from '@/config/app.config';
import { SETTINGS_AREA } from '@/config/navigation';
import { usePermission } from '@/features/auth';

/** Every setting that the person may open, on one page. */
export function SettingsPage() {
  const [settings] = filterNav([SETTINGS_AREA], usePermission().can);
  return (
    <div className="p-4 md:p-6">
      <title>{`Settings · ${appConfig.name}`}</title>
      <h1 className="sr-only">All Settings</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {settings?.items.filter((group) => group.children).map(({ id, label, icon: Icon, children }) => (
          <section key={id} aria-labelledby={`${id}-title`} className="rounded-md border border-line bg-surface p-4">
            <h2 id={`${id}-title`} className="flex items-center gap-2 text-sm font-semibold">
              {Icon && <Icon aria-hidden className="size-4 text-primary" />}
              {label}
            </h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {children?.map((page) => (
                <li key={page.id} className="flex items-center justify-between gap-2">
                  <Link to={page.to ?? ''} className="rounded-md hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">{page.label}</Link>
                  {page.planned && <span className="text-xs text-muted">Coming soon</span>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
