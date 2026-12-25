import { History } from 'lucide-react';
import { generatePath, Link } from 'react-router-dom';
import { EmptyState } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { ROUTES } from '@/config/routes';
import { TextList } from '../components/EntryList';
import { ReleaseFrame } from '../components/ReleaseFrame';
import { CATEGORIES, highlightsOf, releaseDay } from '../utils/release-text';

const link = 'rounded-md text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Every released version, newest first. */
export function VersionHistoryPage() {
  return (
    <ReleaseFrame title="Version History" description="What changed in Retovix POS. Updates arrive on their own, so everyone always uses the latest version.">
      {({ items, latestId }) => {
        const released = items.filter(({ status }) => status === 'released');
        const latest = released.find(({ id }) => id === latestId);
        if (!latest) return <EmptyState icon={History} title="No version is published yet" description={<>The first release notes appear here. See <Link to={ROUTES.roadmap} className={`${link} underline`}>what is planned</Link>.</>} />;
        return (
          <>
            <dl className="grid gap-4 rounded-md border border-line bg-page p-4 text-sm sm:grid-cols-3">
              <div><dt className="text-muted">Your version</dt><dd className="mt-0.5 text-lg font-semibold">{latest.number}</dd></div>
              <div><dt className="text-muted">Latest version</dt><dd className="mt-0.5 text-lg font-semibold">{latest.number}</dd></div>
              <div><dt className="text-muted">Released on</dt><dd className="mt-0.5 text-lg font-semibold">{releaseDay(latest)}</dd></div>
            </dl>
            <ol className="mt-8 border-s border-line ps-6">
              {released.map((release) => {
                const shown = highlightsOf(release, 4);
                const counts = CATEGORIES.flatMap(({ id, title }) => {
                  const count = release.entries.filter(({ category }) => category === id).length;
                  return count ? [`${title}: ${count}`] : [];
                });
                return (
                  <li key={release.id} className="relative pb-10 last:pb-0">
                    <span aria-hidden className="absolute -start-6 top-1.5 size-3 -translate-x-1/2 rounded-full border-2 border-surface bg-primary" />
                    <p className="text-sm text-muted">{releaseDay(release)}</p>
                    <h2 className="mt-0.5 flex flex-wrap items-center gap-2 text-base font-semibold"><span className="min-w-0 break-words">{release.number} {release.name}</span>{release.id === latestId && <Badge variant="success">Your version</Badge>}</h2>
                    <p className="mt-1 text-sm">{release.description}</p>
                    <TextList texts={shown.map(({ text }) => text)} />
                    <p className="mt-3 text-xs text-muted">{counts.join(' · ')}</p>
                    <Link to={generatePath(ROUTES.version, { number: release.number })} aria-label={`All changes in ${release.number}`} className={`${link} mt-2 inline-block text-sm font-medium`}>All changes</Link>
                  </li>
                );
              })}
            </ol>
          </>
        );
      }}
    </ReleaseFrame>
  );
}
