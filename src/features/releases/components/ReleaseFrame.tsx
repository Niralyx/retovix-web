import type { ReactNode } from 'react';
import { AsyncView } from '@/components/shared/states';
import { appConfig } from '@/config/app.config';
import { getErrorMessage } from '@/services/api-error';
import { useReleases } from '../hooks/useReleases';
import type { Releases } from '../services/releases.service';

/** Title, loading and error of the version pages. */
export function ReleaseFrame({ title, description, children }: { title: string; description?: string; children: (releases: Releases) => ReactNode }) {
  const releases = useReleases();
  return (
    <div className="min-h-full bg-surface">
      <title>{`${title} · ${appConfig.name}`}</title>
      <div className="max-w-4xl px-4 pt-6 pb-32 md:px-6">
        <h1 className="text-xl font-semibold break-words">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        <div className="mt-6">
          <AsyncView data={releases.data} isLoading={releases.isLoading} error={releases.error && getErrorMessage(releases.error)} onRetry={() => void releases.refetch()}>{children}</AsyncView>
        </div>
      </div>
    </div>
  );
}
