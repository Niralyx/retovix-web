import { Link } from 'react-router-dom';
import { firstPage, SELL_AREA, type NavArea } from '@/config/navigation';
import { uiText } from '@/constants/ui-text';
import { cn } from '@/lib/cn';

/** The parts of the app for the thumb, with Sell in the middle. */
export function PhoneBar({ areas, current }: { areas: NavArea[]; current: NavArea | undefined }) {
  const others = areas.filter(({ id }) => id !== SELL_AREA.id);
  const sell = areas.find(({ id }) => id === SELL_AREA.id);
  const middle = Math.ceil(others.length / 2);
  const order = sell ? [...others.slice(0, middle), sell, ...others.slice(middle)] : others;
  return (
    <nav aria-label={uiText.mainMenu} className="flex shrink-0 items-stretch border-t border-line bg-surface px-1 pb-[env(safe-area-inset-bottom)] md:hidden">
      {order.map((area) => {
        const active = area.id === current?.id;
        const big = area === sell;
        return (
          <Link
            key={area.id} to={firstPage(area)} aria-current={active ? 'true' : undefined}
            className={cn(
              'flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus',
              big ? 'm-1 rounded-md bg-primary font-semibold text-on-primary' : active ? 'font-semibold' : 'text-muted',
            )}
          >
            <area.icon aria-hidden className={big ? 'size-6' : 'size-5'} strokeWidth={active || big ? 2 : 1.5} />
            <span className="max-w-full truncate">{area.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
