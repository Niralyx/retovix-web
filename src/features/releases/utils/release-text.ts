import { appConfig } from '@/config/app.config';
import { formatIso } from '@/utils/date';
import type { EntryCategory, Release, ReleaseStatus } from '../services/releases.service';

/** In the order of the page. */
export const CATEGORIES: { id: EntryCategory; title: string }[] = [
  { id: 'breaking', title: 'Breaking Changes' },
  { id: 'feature', title: 'New Features' },
  { id: 'improvement', title: 'Improvements' },
  { id: 'fix', title: 'Bug Fixes' },
  { id: 'design', title: 'UI/UX Updates' },
  { id: 'performance', title: 'Performance Improvements' },
  { id: 'security', title: 'Security Updates' },
];
export const STATUS_LABELS: Record<ReleaseStatus, string> = { planned: 'Planned', in_progress: 'In Progress', testing: 'Testing', on_hold: 'On Hold', released: 'Released' };

export const releaseDay = ({ releaseDate }: Release) => (releaseDate ? formatIso(releaseDate, appConfig.locale, { day: 'numeric', month: 'long', year: 'numeric' }) : '');

/** What must be known first, then what is new. */
export const highlightsOf = ({ entries }: Release, most: number) =>
  CATEGORIES.flatMap(({ id }) => entries.filter(({ category }) => category === id)).slice(0, most);
