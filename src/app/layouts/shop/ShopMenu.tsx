import { ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { useId, useState } from 'react';
import { generatePath, Link, useLocation } from 'react-router-dom';
import { AppLogo } from '@/components/layout/logo';
import { isActive, type NavItem } from '@/components/layout/navigation';
import { uiText } from '@/constants/ui-text';
import { SETTINGS_AREA, type NavArea } from '@/config/navigation';
import { ROUTES } from '@/config/routes';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import type { Organization } from '@/features/organization/types/organization.types';
import { cn } from '@/lib/cn';

const focus = 'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus';
const row = (active: boolean) =>
  cn('flex min-h-10 w-full items-center gap-2.5 rounded-md px-3 text-start text-sm font-medium text-on-menu transition-colors', focus, active ? 'bg-menu-active' : 'hover:bg-menu-active/60');

interface ShopMenuProps {
  area: NavArea;
  onNavigate?: () => void;
}

/** The dark menu: logo, the open business, the pages of the chosen part, and the plan. */
export function ShopMenu({ area, onNavigate }: ShopMenuProps) {
  const organization = useCurrentOrganization();
  const { pathname } = useLocation();
  const [choice, setChoice] = useState<{ id: string | null; pathname: string } | null>(null);
  const settings = area.id === SETTINGS_AREA.id;
  const parents = area.items.filter((item) => item.children);
  const current = parents.find((item) => isActive(item, pathname));
  // One menu is open at a time. A new page inside a menu opens that menu.
  const openId = choice && (choice.pathname === pathname || !current) ? choice.id : (current ?? parents.find((item) => item.startsOpen))?.id;
  return (
    <div className="flex min-w-0 flex-1 flex-col bg-menu">
      <div className="mx-3 flex h-header shrink-0 items-center border-b border-surface/10">
        <Link to={ROUTES.home} aria-label="Retovix POS" className={cn('rounded-md', focus)} {...(onNavigate ? { onClick: onNavigate } : {})}>
          <AppLogo inverted />
        </Link>
      </div>
      <div className="min-h-0 scrollbar-slim flex-1 overflow-y-auto px-2 py-3">
        <div className="mb-3 min-h-7 px-2">
          {settings ? (
            <p className="inline-block border-b-2 border-primary pb-1 text-sm font-semibold text-on-menu">{area.label}</p>
          ) : organization && (
            <Link to={ROUTES.organizations} title="Switch organization" className={cn('inline-block max-w-full truncate border-b-2 border-primary pb-1 text-sm font-semibold text-on-menu', focus)}>
              {organization.name}
            </Link>
          )}
        </div>
        <nav aria-label={uiText.mainMenu}>
          <ul className="flex flex-col gap-0.5">
            {area.items.map((item) => (
              <li key={item.id}>
                {item.section && <p className="px-2 pt-4 pb-1.5 text-xs font-semibold tracking-wide text-on-menu-muted uppercase">{item.section}</p>}
                {item.children ? (
                  <Parent
                    item={item} open={item.id === openId} onNavigate={onNavigate}
                    onToggle={() => setChoice({ id: item.id === openId ? null : item.id, pathname })}
                  />
                ) : <Leaf item={item} onNavigate={onNavigate} />}
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {organization?.permissions.includes('business.manage') && <PlanCard organization={organization} />}
    </div>
  );
}

interface RowProps {
  item: NavItem;
  child?: boolean;
  onNavigate?: (() => void) | undefined;
}

function Leaf({ item, child = false, onNavigate }: RowProps) {
  const active = isActive(item, useLocation().pathname);
  const Icon = item.icon;
  const link = (
    <Link
      to={item.to ?? '/'}
      aria-current={active ? 'page' : undefined}
      {...(onNavigate ? { onClick: onNavigate } : {})}
      className={cn(row(active), child && cn('ps-10 font-normal', active && item.add && 'pe-10', !active && 'text-on-menu-muted hover:text-on-menu'))}
    >
      {Icon && <Icon aria-hidden className="size-4 shrink-0" />}
      <span className="min-w-0 truncate">{item.label}</span>
    </Link>
  );
  if (!active || !item.add) return link;
  return (
    <div className="relative">
      {link}
      <Link
        to={item.add.to} aria-label={item.add.label} title={item.add.label}
        {...(onNavigate ? { onClick: onNavigate } : {})}
        className={cn('absolute end-1 top-1 grid size-8 place-items-center rounded-md text-on-menu hover:bg-surface/10', focus)}
      >
        <Plus aria-hidden className="size-4" />
      </Link>
    </div>
  );
}

function Parent({ item, open, onToggle, onNavigate }: RowProps & { open: boolean; onToggle: () => void }) {
  const id = useId();
  const Icon = item.icon;
  const Arrow = open ? ChevronDown : ChevronRight;
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} className={row(false)}>
        {Icon && <Icon aria-hidden className="size-4 shrink-0" />}
        <span className="min-w-0 flex-1 py-1 leading-snug">{item.label}</span>
        <Arrow aria-hidden className="size-4 shrink-0" />
      </button>
      <ul id={id} hidden={!open} className="mb-2 flex-col gap-0.5 not-[[hidden]]:flex">
        {item.children?.map((child) => <li key={child.id}><Leaf item={child} child onNavigate={onNavigate} /></li>)}
      </ul>
    </>
  );
}

function PlanCard({ organization: { tenantId, subscription } }: { organization: Organization }) {
  const { planName, status, trialDaysLeft } = subscription;
  const billing = generatePath(ROUTES.billing, { organizationId: tenantId });
  const link = cn('flex-1 py-2 text-center text-sm font-medium hover:bg-surface/10', focus);
  return (
    <section aria-label="Plan" className="m-2 shrink-0 overflow-hidden rounded-md bg-linear-to-r from-plan-from to-plan-to text-on-menu">
      <div className="px-3 py-2.5 text-sm">
        {status === 'trial_ended' ? <p>Your {planName} trial has ended</p> : <p>You&rsquo;re currently on our {planName} {status === 'trialing' ? 'Trial' : 'plan'}</p>}
        {status === 'trialing' && <p className="mt-0.5 text-xs text-on-menu/80">{trialDaysLeft} day{trialDaysLeft === 1 ? '' : 's'} left</p>}
      </div>
      <div className="flex divide-x divide-surface/15 border-t border-surface/15">
        <Link to={billing} className={link}>Upgrade</Link>
        {status === 'trialing' && <Link to={billing} className={link}>Switch Trial</Link>}
      </div>
    </section>
  );
}
