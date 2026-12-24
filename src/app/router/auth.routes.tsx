import type { RouteObject } from 'react-router-dom';
import { ROUTES } from '@/config/routes';

/** Invitation page for people who are not signed in. */
export const authRoutes: RouteObject[] = [
  { path: ROUTES.acceptInvite, lazy: async () => ({ Component: (await import('@/features/auth/pages/AcceptInvitePage')).AcceptInvitePage }) },
];
