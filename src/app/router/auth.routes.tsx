import type { RouteObject } from 'react-router-dom';
import { ROUTES } from '@/config/routes';

/** Open to everyone: the link belongs to the person who was invited, whoever is signed in on this device. */
export const authRoutes: RouteObject[] = [
  { path: ROUTES.acceptInvite, lazy: async () => ({ Component: (await import('@/features/staff/pages/AcceptInvitePage')).AcceptInvitePage }) },
];
