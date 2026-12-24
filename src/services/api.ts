import { env } from '@/config/env';
import { createApiClient } from './api-client';
import { ApiError } from './api-error';
import { session } from './session';

/** Unwraps `{ data, meta }` envelopes returned by Retovix API while preserving direct payloads. */
export function unwrapData<T>(payload: T | { data: T }): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

const mockFetchAdapter: typeof globalThis.fetch | undefined = env.mock
  ? async (input, init) => {
      const { mockFetch } = await import('@/mocks/mock-fetch');
      return mockFetch(input, init);
    }
  : undefined;

/** The client every feature service uses. */
export const api = createApiClient({
  baseUrl: env.apiUrl,
  getToken: session.getToken,
  onSessionEnd: session.end,
  fetch: mockFetchAdapter,
  refresh: async () => {
    try {
      const response = await api.post<{ accessToken: string } | { data: { accessToken: string } }>(
        '/organization/auth/refresh',
        undefined,
        { skipAuth: true },
      );
      const { accessToken } = unwrapData(response);
      session.setToken(accessToken);
      return accessToken;
    } catch (error) {
      // Only a clear "no" ends the session. Network failures do not.
      if (error instanceof ApiError && [400, 401, 403].includes(error.status)) {
        session.setToken(null);
        return null;
      }
      throw error;
    }
  },
});
