import type { RouteObject } from 'react-router-dom';
import { AppShell } from '@/app/layouts/AppShell';
import { AuthLayout } from '@/app/layouts/AuthLayout';
import { RouteErrorPage } from '@/app/pages/StatusPages';
import { PageLoader } from '@/components/ui/loader';
import { ROUTES } from '@/config/routes';
import { BusinessRoute, GuestRoute, ProtectedRoute } from '@/features/auth';
import { OnboardingShell } from '@/features/onboarding';
import { appRoutes } from './app.routes';
import { authRoutes } from './auth.routes';
import { onboardingRoutes } from './onboarding.routes';
import { organizationRoutes } from './organization.routes';

/** The whole tree: who may open what, and which frame is around it. */
export const routes: RouteObject[] = [
  {
    HydrateFallback: PageLoader,
    errorElement: <RouteErrorPage />,
    children: [
      ...organizationRoutes,
      {
        element: <GuestRoute loader={<PageLoader />} />,
        children: [{ element: <AuthLayout />, children: authRoutes }],
      },
      {
        element: <ProtectedRoute loader={<PageLoader />} loginPath={ROUTES.login} />,
        children: [
          {
            element: <BusinessRoute />,
            children: [{ element: <OnboardingShell />, children: onboardingRoutes }],
          },
          {
            element: <AppShell />,
            children: appRoutes,
          },
        ],
      },
    ],
  },
];
