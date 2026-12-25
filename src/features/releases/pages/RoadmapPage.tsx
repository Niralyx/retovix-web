import { Milestone } from 'lucide-react';
import { EmptyState } from '@/components/shared/states';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { EntryList } from '../components/EntryList';
import { ReleaseFrame } from '../components/ReleaseFrame';
import type { ReleaseStatus } from '../services/releases.service';
import { STATUS_LABELS } from '../utils/release-text';

const LOOK: Record<ReleaseStatus, 'neutral' | 'info' | 'warning' | 'success'> = { planned: 'neutral', in_progress: 'info', testing: 'info', on_hold: 'warning', released: 'success' };

/** What is not released yet, the next version first. */
export function RoadmapPage() {
  return (
    <ReleaseFrame title="Upcoming Versions" description="What we want to build next, in this order.">
      {({ items }) => {
        const upcoming = items.filter(({ status }) => status !== 'released').reverse();
        if (!upcoming.length) return <EmptyState icon={Milestone} title="Nothing is planned here yet" />;
        return (
          <>
            <Alert variant="info" title="Not available yet">These features are plans, and plans can change. What you can use today is in the version history.</Alert>
            <ol className="mt-6 flex flex-col gap-4">
              {upcoming.map((release, i) => (
                <li key={release.id} className="rounded-md border border-line p-4 md:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="me-auto min-w-0 text-base font-semibold break-words">{release.number} {release.name}</h2>
                    <Badge variant={LOOK[release.status]}>{STATUS_LABELS[release.status]}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">{release.expected ? `Expected: ${release.expected}` : 'No date yet'}</p>
                  <p className="mt-2 text-sm">{release.description}</p>
                  {release.entries.length > 0 && (
                    <details className="mt-3" open={i === 0}>
                      <summary className="w-fit cursor-pointer rounded-md py-1 text-sm font-medium text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
                        Planned features<span className="sr-only"> of {release.number}</span>
                      </summary>
                      <div className="mt-3"><EntryList entries={release.entries} level="h3" /></div>
                    </details>
                  )}
                </li>
              ))}
            </ol>
          </>
        );
      }}
    </ReleaseFrame>
  );
}
