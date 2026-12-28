import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { isActive, type NavItem } from '../navigation';

/** The pages of one part of the app. Phones scroll them sideways, and start at the open one. */
export function SectionTabs({ label, items, className }: { label: string; items: NavItem[]; className?: string }) {
  const { pathname } = useLocation();
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const open = row.current?.querySelector<HTMLElement>('[aria-current]');
    if (!row.current || !open) return;
    const [around, tab] = [row.current.getBoundingClientRect(), open.getBoundingClientRect()];
    if (tab.left < around.left) row.current.scrollLeft += tab.left - around.left;
    else if (tab.right > around.right) row.current.scrollLeft += tab.right - around.right;
  }, [pathname]);
  return (
    <nav ref={row} aria-label={label} className={cn('scrollbar-none flex min-w-0 gap-5 overflow-x-auto', className)}>
      {items.map((item) => {
        const active = isActive(item, pathname);
        return (
          <Link
            key={item.id} to={item.to ?? '/'} aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-10 shrink-0 items-center border-b-2 pt-0.5 text-sm whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus',
              active ? 'border-primary font-semibold' : 'border-transparent text-muted hover:text-foreground',
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
