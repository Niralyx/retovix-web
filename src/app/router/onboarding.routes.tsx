import { Navigate, type RouteObject } from 'react-router-dom';
import { ROUTES } from '@/config/routes';

/** The checklist of a new shop, and the steps that have no feature of their own. */
export const onboardingRoutes: RouteObject[] = [
  { path: ROUTES.gettingStarted, lazy: async () => ({ Component: (await import('@/features/onboarding/pages/GettingStartedPage')).GettingStartedPage }) },
  { path: ROUTES.storePreferences, lazy: async () => ({ Component: (await import('@/features/onboarding/pages/StorePreferencesPage')).StorePreferencesPage }) },
  { path: ROUTES.inviteUsers, lazy: async () => ({ Component: (await import('@/features/onboarding/pages/InviteUsersPage')).InviteUsersPage }) },
  // The address of the first version of the setup.
  { path: '/onboarding', element: <Navigate to={ROUTES.gettingStarted} replace /> },
];
