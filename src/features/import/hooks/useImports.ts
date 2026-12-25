import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { importService } from '../services/import.service';
import type { ImportJob } from '../types/import.types';

const importKeys = { all: ['imports'] as const, list: (module: string) => ['imports', 'list', module] as const, one: (id: string) => ['imports', 'one', id] as const };
export const isWorking = (job: Pick<ImportJob, 'status'>) => job.status === 'queued' || job.status === 'running';

export function useImportHistory(module: string) {
  return useInfiniteQuery({
    queryKey: importKeys.list(module),
    queryFn: ({ pageParam, signal }) => importService.list(module, pageParam, signal),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (pages.reduce((sum, { items }) => sum + items.length, 0) < last.total && last.items.length ? pages.length + 1 : undefined),
    meta: { quiet: true },
    refetchInterval: ({ state }) => (state.data?.pages.some(({ items }) => items.some(isWorking)) ? 3000 : false),
    refetchOnMount: 'always',
  });
}

/** Asks again every second until the import has ended. */
export function useImport(id: string) {
  return useQuery({
    queryKey: importKeys.one(id),
    queryFn: ({ signal }) => importService.get(id, signal),
    meta: { quiet: true },
    refetchInterval: ({ state }) => (state.data && isWorking(state.data) ? 1000 : false),
  });
}

export function useUndoImport(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => importService.undo(id),
    onSuccess: (job) => client.setQueryData(importKeys.one(id), job),
  });
}
