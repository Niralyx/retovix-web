import { createContext, useContext } from 'react';
import type { AuthUser, Credentials } from '../types/auth.types';

export interface Auth {
  /** error: the server could not be reached while restoring. */
  status: 'loading' | 'signedIn' | 'signedOut' | 'error';
  user: AuthUser | null;
  signIn: (credentials: Credentials) => Promise<void>;
  /** After confirming the emailed code, which signs in without a password. */
  signedInAs: (accessToken: string, user: AuthUser) => void;
  signOut: () => Promise<void>;
  retry: () => void;
  /** After the person changed their own profile. */
  updateUser: (changes: Partial<AuthUser>) => void;
}

export const AuthContext = createContext<Auth | null>(null);

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth needs AuthProvider');
  return auth;
}
