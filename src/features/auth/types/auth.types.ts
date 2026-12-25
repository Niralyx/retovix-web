export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  phone?: string;
  /** Chosen at sign-up; fills in the business setup. */
  signup?: { industry: string; state: string; plan: string; billing: string };
}

export interface Credentials {
  email: string;
  password: string;
  remember?: boolean;
}
