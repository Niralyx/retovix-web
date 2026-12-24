import { env } from '@/config/env';
import { createApiClient } from './api-client';
import { ApiError } from './api-error';
import { session, type OpenBusiness } from './session';

/** Unwraps `{ data, meta }` envelopes returned by Retovix API while preserving direct payloads. */
export function unwrapData<T>(payload: T | { data: T }): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}

/** The shape of every successful answer. */
export interface ApiAnswer<T> {
  success: true;
  message: string;
  data: T;
}

/** Not in the API yet. Remove each one when it is built. */
const NOT_BUILT = ['/invitations/accept', '/tenant/email/', '/staff/invitations', '/tenant/imports'];

const fetchWithSamples: typeof globalThis.fetch | undefined = env.mock
  ? async (input, init) => {
      const path = String(input).replace(env.apiUrl, '');
      if (!NOT_BUILT.some((start) => path.startsWith(start))) return globalThis.fetch(input, init);
      const { mockFetch } = await import('@/mocks/mock-fetch');
      return mockFetch(path, init);
    }
  : undefined;

/** The client every feature service uses. */
export const api = createApiClient({
  baseUrl: env.apiUrl,
  getToken: session.getToken,
  onSessionEnd: session.end,
  fetch: fetchWithSamples,
  refresh: async () => {
    const before = session.getBusiness()?.id;
    try {
      const { data } = await api.post<ApiAnswer<{ accessToken: string; tenant: OpenBusiness | null }>>(
        '/organization/auth/refresh',
        before ? { tenantId: before } : undefined,
        { skipAuth: true },
      );
      // Another business was opened meanwhile: its token is the right one.
      if (session.getBusiness()?.id !== before && session.getToken()) return session.getToken();
      const { accessToken, tenant } = data;
      session.setToken(accessToken);
      session.setBusiness(tenant ?? null);
      return accessToken;
    } catch (error) {
      // Only a clear "no" ends the session. Network failures do not.
      if (error instanceof ApiError && [400, 401, 403].includes(error.status)) {
        session.setToken(null);
        session.setBusiness(null);
        return null;
      }
      throw error;
    }
  },
});
