import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { filterNav } from '@/components/layout/navigation';
import { PageBar } from '@/components/layout/page';
import { appConfig } from '@/config/app.config';
import { SETTINGS_AREA } from '@/config/navigation';
import { usePermission } from '@/features/auth';

/** What each page is for, by its id in the menu. */
const HINTS: Record<string, string> = {
  'business-profile': 'Name, address and phone on your bills, and your logo',
  stores: 'Where you sell and keep stock: add, change and close them',
  subscription: 'Your plan, its price and your trial',
  'download-data': 'A copy of everything in your shop, as one Excel file',
  users: 'Who may open this shop, and what they may do',
  roles: 'What a cashier, a manager and the others may do',
  taxes: 'Tax rates, GST registration and the tax for new items',
  'billing-preferences': 'How the total of a bill is rounded',
};

/** Every setting that the person may open, on one page. */
export function SettingsPage() {
  const [settings] = filterNav([SETTINGS_AREA], usePermission().can);
  return (
    <div className="min-h-full bg-surface">
      <title>{`Settings · ${appConfig.name}`}</title>
      <PageBar title="All Settings" />
      <div className="max-w-5xl divide-y divide-line px-4 md:px-6">
        {settings?.items.filter((group) => group.children).map(({ id, label, icon: Icon, children }) => (
          <section key={id} aria-labelledby={`${id}-title`} className="grid gap-x-8 gap-y-2 py-5 md:grid-cols-[14rem_1fr]">
            <h2 id={`${id}-title`} className="flex items-center gap-2 self-start text-base font-semibold md:pt-3">{Icon && <Icon aria-hidden className="size-4 text-primary" />}{label}</h2>
            <ul className="-mx-3 md:mx-0">
              {children?.map((page) => (
                <li key={page.id}>
                  <Link to={page.to ?? ''} aria-describedby={HINTS[page.id] && `${page.id}-hint`} aria-label={page.label} className="flex items-center gap-4 rounded-md px-3 py-3 hover:bg-page focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus">
                    <span className="min-w-0 flex-1"><span className="block font-medium">{page.label}</span>{HINTS[page.id] && <span id={`${page.id}-hint`} className="block text-sm text-muted">{HINTS[page.id]}</span>}</span>
                    <ChevronRight aria-hidden className="size-4 shrink-0 text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
