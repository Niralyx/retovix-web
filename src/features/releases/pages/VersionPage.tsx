import { ArrowLeft, History } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/shared/states';
import { ROUTES } from '@/config/routes';
import { EntryList } from '../components/EntryList';
import { ReleaseFrame } from '../components/ReleaseFrame';
import { useMarkRead } from '../hooks/useReleases';
import type { Release } from '../services/releases.service';
import { releaseDay } from '../utils/release-text';

/** The release notes of one version. */
export function VersionPage() {
  const { number = '' } = useParams();
  return (
    <ReleaseFrame title={`Version ${number}`}>
      {({ items, unreadId }) => {
        const release = items.find((one) => one.number === number && one.status === 'released');
        return (
          <>
            <Link to={ROUTES.versions} className="mb-6 inline-flex items-center gap-1.5 rounded-md text-sm text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
              <ArrowLeft aria-hidden className="size-4" />All versions
            </Link>
            {release ? <Notes release={release} unread={release.id === unreadId} /> : <EmptyState icon={History} title="This version is not released" description="Its release notes appear here once it is." />}
          </>
        );
      }}
    </ReleaseFrame>
  );
}

function Notes({ release, unread }: { release: Release; unread: boolean }) {
  const { mutate } = useMarkRead();
  // Whoever opens the notes has read them.
  useEffect(() => { if (unread) mutate(release.id); }, [unread, mutate, release.id]);
  return (
    <article>
      <p className="text-base font-semibold">{release.name}</p>
      <p className="text-sm text-muted">Released on {releaseDay(release)}</p>
      <p className="mt-3 mb-8 text-sm">{release.description}</p>
      <EntryList entries={release.entries} />
    </article>
  );
}
