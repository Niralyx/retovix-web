import type { Permission } from '@/config/permissions';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string;
  phone?: string;
  /** Chosen at sign-up; fills in the business setup. */
  signup?: { industry: string; state: string; plan: string; billing: string };
  /** Sent by the server when it decides permissions itself. */
  permissions?: Permission[];
}

export interface Credentials {
  email: string;
  password: string;
  remember?: boolean;
}
