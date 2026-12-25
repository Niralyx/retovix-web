import { api, type ApiAnswer } from '@/services/api';

export type ReleaseStatus = 'planned' | 'in_progress' | 'testing' | 'on_hold' | 'released';
export type EntryCategory = 'feature' | 'improvement' | 'fix' | 'design' | 'performance' | 'security' | 'breaking';

export interface Release {
  id: string;
  number: string;
  name: string;
  description: string;
  status: ReleaseStatus;
  /** Null: not released. */
  releaseDate: string | null;
  /** Such as "Early 2027". Empty: no period is known. */
  expected: string;
  entries: { category: EntryCategory; text: string }[];
}
export interface Releases {
  /** The version that everyone uses. Null: nothing is released yet. */
  latestId: string | null;
  /** The latest one, while this person has not read about it. */
  unreadId: string | null;
  /** Highest number first. */
  items: Release[];
}

export const releasesService = {
  list: async (signal?: AbortSignal) => (await api.get<ApiAnswer<Releases>>('/releases', { signal })).data,
  markRead: async (id: string) => { await api.post(`/releases/${encodeURIComponent(id)}/read`); },
};
