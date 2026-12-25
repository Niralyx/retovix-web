import { Megaphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Tooltip } from '@/components/ui/tooltip';
import { ROUTES } from '@/config/routes';
import { useReleases } from '../hooks/useReleases';

/** In the top bar while there is a new version to read. The account menu always leads there. */
export function WhatsNewLink() {
  if (!useReleases().data?.unreadId) return null;
  return (
    <Tooltip text="What's New" placement="bottom">
      <Link to={ROUTES.versions} aria-label="What's New, a new version" className="relative grid size-control place-items-center rounded-md hover:bg-subtle focus-visible:outline-2 focus-visible:outline-focus">
        <Megaphone aria-hidden className="size-5" strokeWidth={1.5} />
        <span aria-hidden className="absolute end-1.5 top-1.5 size-2.5 rounded-full border-2 border-surface bg-danger" />
      </Link>
    </Tooltip>
  );
}
