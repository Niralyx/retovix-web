import { Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FullscreenButton } from '@/components/layout/fullscreen';
import { AppLogo } from '@/components/layout/logo';
import { SectionTabs } from '@/components/layout/tabs';
import { firstPage, pagesOf, SELL_AREA, type NavArea } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { WhatsNewLink } from '@/features/releases';
import { cn } from '@/lib/cn';
import { AccountMenu } from './AccountMenu';

const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const part = (sell: boolean, active: boolean) =>
  cn(
    'flex h-control-sm items-center gap-1.5 px-3 text-sm font-medium whitespace-nowrap transition-colors pointer-coarse:h-control', focus,
    sell ? 'bg-primary font-semibold text-on-primary hover:bg-primary-hover' : active ? 'bg-subtle font-semibold' : 'text-muted hover:bg-subtle hover:text-foreground',
  );

interface TopBarProps {
  /** Only what the person may open. */
  areas: NavArea[];
  current: NavArea | undefined;
  onFind: () => void;
}

/** The parts of the app in one line, and the pages of the open part below it. */
export function TopBar({ areas, current, onFind }: TopBarProps) {
  const organization = useCurrentOrganization();
  const pages = current ? pagesOf(current.items) : [];
  return (
    <header className="shrink-0 border-b border-line bg-surface">
      <div className="flex h-header items-center gap-3 px-4 md:h-12 md:gap-5 md:px-6">
        <Link to={ROUTES.home} aria-label="Retovix POS" className={cn('flex shrink-0', focus)}>
          <AppLogo small className="max-lg:hidden" /><AppLogo compact className="lg:hidden" />
        </Link>
        <nav aria-label={uiText.mainMenu} className="hidden items-center gap-1 md:flex">
          {areas.map((area) => (
            <Link key={area.id} to={firstPage(area)} aria-current={area.id === current?.id ? 'true' : undefined} className={part(area.id === SELL_AREA.id, area.id === current?.id)}>
              {area.id === SELL_AREA.id && <area.icon aria-hidden className="size-4" />}{area.label}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex min-w-0 items-center gap-1 md:gap-2">
          {organization && <Link to={ROUTES.organizations} title="Switch organization" className={cn('max-w-48 truncate px-2 text-sm font-medium hover:underline md:max-lg:hidden', focus)}>{organization.name}</Link>}
          <button type="button" onClick={onFind} aria-label="Find or do" className={cn('flex h-control shrink-0 items-center gap-2 text-sm text-muted hover:text-foreground max-xl:size-control max-xl:justify-center xl:h-control-sm xl:w-60 xl:border xl:border-control-line xl:px-3 xl:pointer-coarse:h-control', focus)}>
            <Search aria-hidden className="size-4" /><span className="hidden xl:inline">Find or do</span><kbd className="ms-auto hidden font-sans text-xs xl:inline">Ctrl+K</kbd>
          </button>
          <FullscreenButton size="sm" className="max-md:hidden" />
          <WhatsNewLink />
          <AccountMenu />
        </div>
      </div>
      {current && pages.length > 1 && <SectionTabs label={`Pages of ${current.label}`} items={pages} className="px-4 md:px-6" />}
    </header>
  );
}
