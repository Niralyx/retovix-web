import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { releasesService, type Releases } from '../services/releases.service';

const key = ['releases'];

/** Versions change rarely, so one answer serves the menu, the announcement and the pages. */
export const useReleases = () => useQuery({ queryKey: key, queryFn: ({ signal }) => releasesService.list(signal), staleTime: 30 * 60_000 });

export function useMarkRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => releasesService.markRead(id),
    onSuccess: () => client.setQueryData<Releases>(key, (old) => old && { ...old, unreadId: null }),
  });
}
