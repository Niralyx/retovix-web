import { Navigate, type RouteObject } from 'react-router-dom';
import { ROUTES } from '@/config/routes';

/** The checklist of a new shop. */
export const onboardingRoutes: RouteObject[] = [
  { path: ROUTES.gettingStarted, lazy: async () => ({ Component: (await import('@/features/onboarding/pages/GettingStartedPage')).GettingStartedPage }) },
  // The address of the first version of the setup.
  { path: '/onboarding', element: <Navigate to={ROUTES.gettingStarted} replace /> },
];
