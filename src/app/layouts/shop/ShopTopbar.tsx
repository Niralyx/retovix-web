import { Menu } from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { isActive } from '@/components/layout/navigation';
import { useSidebar } from '@/components/layout/sidebar';
import { IconButton } from '@/components/ui/button';
import { uiText } from '@/constants/ui-text';
import { ALL_PAGES } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { usePermission } from '@/features/auth';
import { cn } from '@/lib/cn';

const tab = 'flex h-full items-center border-b-2 border-transparent text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus';

/** Tabs on the home pages, the page name elsewhere. The menu button is for phones and tablets. */
export function ShopTopbar() {
  const { pathname } = useLocation();
  const { openMobile, isMobileOpen } = useSidebar();
  const page = ALL_PAGES.find((item) => isActive(item, pathname));
  const organization = useCurrentOrganization();
  const owner = usePermission().can('business.manage');
  const setup = pathname === ROUTES.gettingStarted;
  return (
    <header className={cn('flex h-header shrink-0 items-center gap-3 border-b border-line bg-surface px-3 md:px-6', (page?.ownHeader || (page?.add && page.to !== pathname)) && 'lg:hidden')}>
      <IconButton icon={Menu} label={uiText.openMenu} aria-expanded={isMobileOpen} aria-haspopup="dialog" className="lg:hidden" onClick={openMobile} />
      {page?.id === 'home' ? (
        <nav aria-label="Home pages" className="flex h-full gap-6">
          <NavLink to={ROUTES.home} end className={({ isActive: on }) => cn(tab, on ? 'border-primary text-foreground' : 'text-muted hover:text-foreground')}>Dashboard</NavLink>
          {owner && <NavLink to={ROUTES.gettingStarted} aria-current={setup ? 'page' : undefined} className={cn(tab, setup ? 'border-primary text-foreground' : 'text-muted hover:text-foreground')}>Getting Started</NavLink>}
        </nav>
      ) : page?.id === 'business-profile' ? (
        <div className="flex min-w-0 items-baseline gap-2.5">
          <h1 className="text-lg font-medium whitespace-nowrap">Business Profile</h1>
          {organization && <p className="truncate border-s border-control-line ps-2.5 text-sm">ID: {organization.orgId}</p>}
        </div>
      ) : (
        page && <p className={cn(tab, 'border-primary text-foreground')}>{page.label}</p>
      )}
    </header>
  );
}
