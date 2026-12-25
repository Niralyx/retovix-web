import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { registersService, type SessionQuery } from '../services/registers.service';

const registerKeys = { all: ['registers'] as const, list: ['registers', 'list'] as const, sessions: (query: SessionQuery) => ['registers', 'sessions', query] as const, session: (id: string) => ['registers', 'session', id] as const };

export function useRegisters(enabled = true) {
  return useQuery({ enabled, queryKey: registerKeys.list, queryFn: ({ signal }) => registersService.list(signal) });
}

export function useSessions(query: SessionQuery) {
  return useQuery({ queryKey: registerKeys.sessions(query), queryFn: ({ signal }) => registersService.sessions(query, signal), placeholderData: keepPreviousData });
}

export function useSession(id: string) {
  return useQuery({ queryKey: registerKeys.session(id), queryFn: ({ signal }) => registersService.session(id, signal) });
}

/** `useChangeRegisters<Session>().mutateAsync(() => registersService.open(id, 500))` */
export function useChangeRegisters<T>() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<T>) => change(),
    // The first register finishes step 6 of the setup.
    onSuccess: () => Promise.all([registerKeys.all, ['onboarding'], ['organizations']].map((queryKey) => client.invalidateQueries({ queryKey }))),
  });
}
