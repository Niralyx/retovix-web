import { api, type ApiAnswer } from '@/services/api';
import { session } from '@/services/session';
import type { AuthUser, Credentials } from '../types/auth.types';

/** As the API sends it. */
export interface ApiAccount {
  id: string;
  email: string;
  name: string;
  phone: string;
  industry: string;
  state: string;
  plan: string;
  billing: string;
}

export const toAuthUser = ({ id, email, name, phone, ...signup }: ApiAccount): AuthUser => ({
  id, email, name, phone, role: 'owner',
  signup: { industry: signup.industry, state: signup.state, plan: signup.plan, billing: signup.billing },
});

const account = async () => toAuthUser((await api.get<ApiAnswer<ApiAccount>>('/organization/account')).data);

// The only file to change for other endpoints.
export const authService = {
  async signIn(credentials: Credentials): Promise<AuthUser> {
    const { data } = await api.post<ApiAnswer<{ accessToken: string }>>('/organization/auth/login', credentials, { skipAuth: true });
    session.setToken(data.accessToken);
    session.setBusiness(null);
    return account();
  },

  /** The person signed in before a reload, or null. Throws when the server is unreachable. */
  async restore(): Promise<AuthUser | null> {
    const token = await api.refresh();
    return token ? account() : null;
  },

  /** Asks the server whether the session still exists. An ended one is announced through `session.onEnd`. */
  async check(): Promise<void> {
    await account();
  },

  async signOut(): Promise<void> {
    await api.post('/organization/auth/logout', undefined, { skipAuth: true });
  },
};
