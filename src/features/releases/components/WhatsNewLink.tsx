import { Megaphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Tooltip } from '@/components/ui/tooltip';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/cn';
import { useReleases } from '../hooks/useReleases';

/** The icon in the rail, with a dot while there is something to read. */
export function WhatsNewLink({ current, className, onNavigate }: { current: boolean; className?: string; onNavigate?: (() => void) | undefined }) {
  const unread = Boolean(useReleases().data?.unreadId);
  return (
    <Tooltip text="What's New" placement="right">
      <Link
        to={ROUTES.versions} aria-label={unread ? "What's New, a new version" : "What's New"} aria-current={current ? 'true' : undefined}
        {...(onNavigate ? { onClick: onNavigate } : {})} className={cn(className, 'relative', current && 'bg-menu-active text-on-menu')}
      >
        <Megaphone aria-hidden className="size-5" strokeWidth={1.5} />
        {unread && <span aria-hidden className="absolute end-2 top-2 size-2 rounded-full bg-primary" />}
      </Link>
    </Tooltip>
  );
}
