import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/cn';

const pages = [{ to: ROUTES.taxRates, label: 'Tax Rates' }, { to: ROUTES.gstSettings, label: 'GST Settings' }];

export const TaxesLayout = () => <div className="flex min-h-full flex-col bg-surface"><Outlet /></div>;

/** Title bar of the tax pages, with the switch between them. */
export const TaxHeader = ({ children, actions }: { children: ReactNode; actions?: ReactNode }) => (
  <header className="sticky top-0 z-(--z-sticky) flex min-h-header shrink-0 flex-wrap items-center gap-x-5 gap-y-2 border-b border-line bg-surface px-4 py-2 md:px-6">
    <nav aria-label="Taxes" className="flex rounded-md bg-subtle p-0.5">
      {pages.map(({ to, label }) => (
        <NavLink
          key={to} to={to}
          className={({ isActive }) => cn('flex min-h-8 items-center rounded-md px-3 text-sm focus-visible:outline-2 focus-visible:outline-focus', isActive ? 'bg-surface font-semibold text-primary' : 'text-muted hover:text-foreground')}
        >
          {label}
        </NavLink>
      ))}
    </nav>
    <div className="flex min-w-0 items-center gap-1">{children}</div>
    {actions && <div className="ms-auto flex items-center gap-2">{actions}</div>}
  </header>
);
