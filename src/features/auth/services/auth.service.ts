import { api, unwrapData } from '@/services/api';
import { session } from '@/services/session';
import type { AuthUser, Credentials } from '../types/auth.types';

interface ApiProfile {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  name?: string;
  role?: string;
}

function toAuthUser(profile: ApiProfile): AuthUser {
  const fullName = [profile.firstName, profile.lastName].filter(Boolean).join(' ').trim();
  return {
    id: profile.id,
    email: profile.email,
    name: profile.name || fullName || profile.email,
    role: profile.role || 'member',
  };
}

// The only file to change for other endpoints.
export const authService = {
  async signIn(credentials: Credentials): Promise<AuthUser> {
    const loginRes = await api.post<{ accessToken: string } | { data: { accessToken: string } }>(
      '/organization/auth/login',
      credentials,
      { skipAuth: true },
    );
    const { accessToken } = unwrapData(loginRes);
    session.setToken(accessToken);
    const meRes = await api.get<ApiProfile | { data: ApiProfile }>('/organization/account');
    return toAuthUser(unwrapData(meRes));
  },

  /** The person signed in before a reload, or null. Throws when the server is unreachable. */
  async restore(): Promise<AuthUser | null> {
    const token = await api.refresh();
    if (!token) return null;
    const meRes = await api.get<ApiProfile | { data: ApiProfile }>('/organization/account');
    return toAuthUser(unwrapData(meRes));
  },

  async signOut(): Promise<void> {
    await api.post('/organization/auth/logout', undefined, { skipAuth: true });
  },
};
