import type { SignupInput } from '../types/organization.types';

/** A sign-up that waits for its code. Kept for this tab, so a reload does not lose it. Never holds the password. */
export interface PendingSignup extends Omit<SignupInput, 'password' | 'terms'> {
  verificationId: string;
  /** Time in ms when a new code may be asked for. */
  resendAt: number;
}

const KEY = 'retovix_pending_signup';

export const pendingSignup = {
  get(): PendingSignup | null {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as PendingSignup | null;
    } catch {
      return null;
    }
  },
  set(value: PendingSignup) {
    sessionStorage.setItem(KEY, JSON.stringify(value));
  },
  clear() {
    sessionStorage.removeItem(KEY);
  },
};
