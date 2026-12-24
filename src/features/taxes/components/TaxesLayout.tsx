import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/cn';

const pages = [{ to: ROUTES.taxRates, label: 'Tax Rates' }, { to: ROUTES.gstSettings, label: 'GST Settings' }];

/** The small menu of the tax pages, beside the chosen one. */
export function TaxesLayout() {
  return (
    <div className="flex min-h-full flex-col bg-surface lg:flex-row">
      <div className="shrink-0 border-line max-lg:border-b lg:w-64 lg:border-e">
        <div className="lg:sticky lg:top-0">
          <p className="hidden h-header items-center border-b border-line px-5 text-lg font-medium lg:flex">Taxes</p>
          <nav aria-label="Taxes" className="flex gap-1 p-2 lg:flex-col">
            {pages.map(({ to, label }) => (
              <NavLink
                key={to} to={to}
                className={({ isActive }) => cn('flex min-h-10 items-center rounded-md px-3 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus', isActive ? 'bg-secondary font-medium' : 'hover:bg-subtle')}
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col"><Outlet /></div>
    </div>
  );
}

export const TaxHeader = ({ children, actions }: { children: ReactNode; actions?: ReactNode }) => (
  <header className="flex min-h-header shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-1.5 md:px-6">
    <div className="flex min-w-0 items-center gap-1">{children}</div>
    {actions && <div className="flex items-center gap-2">{actions}</div>}
  </header>
);
