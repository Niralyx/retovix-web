import { useIsFetching, useIsMutating } from '@tanstack/react-query';
import { useNavigation } from 'react-router-dom';
import { useDelayedLoading } from '@/hooks/useDelayedLoading';

/**
 * A thin line at the top edge while the next page or any data is on its way. The page itself stays.
 * Queries that ask again and again have `meta: { quiet: true }`.
 */
export function ActivityLine() {
  const moving = useNavigation().state !== 'idle';
  const fetching = useIsFetching({ predicate: ({ meta }) => !meta?.quiet }) > 0;
  const saving = useIsMutating() > 0;
  const shown = useDelayedLoading(moving || fetching || saving, 120, 400);
  // The loaders of the page tell screen readers.
  return shown && <div aria-hidden data-activity className="pointer-events-none fixed inset-x-0 top-0 z-(--z-toast) h-0.75 overflow-hidden"><div className="h-full w-1/3 animate-indeterminate bg-primary" /></div>;
}
