import { ArrowLeftToLine, ArrowRightToLine, Building2, ListChecks, LogOut, Search, Settings, UserRound, type LucideIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { filterNav } from '@/components/layout/navigation';
import { useSidebar } from '@/components/layout/sidebar';
import { Avatar } from '@/components/ui/avatar';
import { DropdownMenu, type MenuItem } from '@/components/ui/dropdown-menu';
import { Tooltip } from '@/components/ui/tooltip';
import { uiText } from '@/constants/ui-text';
import { firstPage, NAV_AREAS, RELEASES_AREA, SETTINGS_AREA } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { useAuth, usePermission } from '@/features/auth';
import { WhatsNewLink } from '@/features/releases';
import { cn } from '@/lib/cn';

const focus = 'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus';
const small = cn('grid size-10 place-items-center rounded-md text-on-menu-muted hover:bg-menu-active hover:text-on-menu', focus);
const big = (active: boolean) =>
  cn(
    'relative flex w-full flex-col items-center gap-1.5 px-1 py-3 text-center text-[0.7rem] leading-tight transition-colors', focus,
    active
      ? 'bg-linear-to-r from-primary/45 to-primary/10 font-semibold text-on-menu before:absolute before:inset-y-0 before:start-0 before:w-0.5 before:bg-primary'
      : 'text-on-menu-muted hover:bg-menu-active hover:text-on-menu',
  );

interface ShopRailProps {
  areaId: string;
  onSearch: () => void;
  onNavigate?: () => void;
  /** Inside the drawer of phones there is nothing to collapse. */
  collapsible?: boolean;
}

/** The black strip with the parts of the app on top, and settings and account below. */
export function ShopRail({ areaId, onSearch, onNavigate, collapsible = false }: ShopRailProps) {
  const { user, signOut } = useAuth();
  const { can } = usePermission();
  const owner = can('business.manage');
  const [settings] = filterNav([SETTINGS_AREA], can);
  const { isCollapsed, toggleCollapsed } = useSidebar();
  const navigate = useNavigate();
  const go = (label: string, icon: LucideIcon, to: string): MenuItem => ({
    label, icon, href: to,
    onSelect: () => {
      onNavigate?.();
      void navigate(to);
    },
  });

  return (
    <div className="flex w-rail shrink-0 flex-col items-center overflow-y-auto scrollbar-slim bg-rail">
      {collapsible && (
        <div className="grid h-header w-full shrink-0 place-items-center">
          <button type="button" aria-label={isCollapsed ? uiText.expand : uiText.collapse} aria-expanded={!isCollapsed} onClick={toggleCollapsed} className={small}>
            {isCollapsed ? <ArrowRightToLine aria-hidden className="size-5" /> : <ArrowLeftToLine aria-hidden className="size-5" />}
          </button>
        </div>
      )}
      <nav aria-label="Parts of the app" className="w-full border-t border-surface/15 pt-3">
        <ul className="flex flex-col gap-1">
          {filterNav(NAV_AREAS, can).map((area) => (
            <li key={area.id}>
              <Link to={firstPage(area)} aria-current={area.id === areaId ? 'true' : undefined} {...(onNavigate ? { onClick: onNavigate } : {})} className={big(area.id === areaId)}>
                <area.icon aria-hidden className="size-5" strokeWidth={1.5} />
                {area.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-3 w-full border-t border-surface/15 pt-3">
        <button type="button" onClick={onSearch} className={big(false)}>
          <Search aria-hidden className="size-5" strokeWidth={1.5} />
          {uiText.search}
        </button>
      </div>

      <div className="mt-auto flex flex-col items-center gap-1 py-3">
        {owner && <Tooltip text="Getting Started" placement="right">
          <Link to={ROUTES.gettingStarted} aria-label="Getting Started" {...(onNavigate ? { onClick: onNavigate } : {})} className={small}>
            <ListChecks aria-hidden className="size-5" strokeWidth={1.5} />
          </Link>
        </Tooltip>}
        <WhatsNewLink onNavigate={onNavigate} current={areaId === RELEASES_AREA.id} className={small} />
        {settings && <Tooltip text={SETTINGS_AREA.label} placement="right" className="flex w-rail">
          <Link
            to={owner ? ROUTES.businessProfile : firstPage(settings)}
            aria-label={SETTINGS_AREA.label}
            aria-current={areaId === SETTINGS_AREA.id ? 'true' : undefined}
            {...(onNavigate ? { onClick: onNavigate } : {})}
            className={big(areaId === SETTINGS_AREA.id)}
          >
            <Settings aria-hidden className="size-5" strokeWidth={1.5} />
          </Link>
        </Tooltip>}
        {user && (
          <DropdownMenu
            placement="right-end"
            header={
              <div className="max-w-56 text-sm">
                <p className="truncate font-medium">{user.name}</p>
                <p className="truncate text-muted">{user.email}</p>
              </div>
            }
            items={[
              go('My profile', UserRound, ROUTES.profile),
              go('My organizations', Building2, ROUTES.organizations),
              { kind: 'separator' },
              { label: 'Sign out', icon: LogOut, onSelect: () => void signOut().catch(() => undefined) },
            ]}
            trigger={(props) => (
              <button type="button" {...props} aria-label={uiText.account(user.name)} className={cn('mt-1 rounded-full', focus)}>
                <Avatar decorative size="md" name={user.name} src={user.avatarUrl} />
              </button>
            )}
          />
        )}
      </div>
    </div>
  );
}
