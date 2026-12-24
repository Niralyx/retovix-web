import type { RouteObject } from 'react-router-dom';
import { ROUTES } from '@/config/routes';

/** The 8-step shop setup for admin-provisioned businesses. */
export const onboardingRoutes: RouteObject[] = [
  {
    path: ROUTES.onboarding,
    lazy: async () => ({ Component: (await import('@/features/onboarding/pages/OnboardingWizardPage')).OnboardingWizardPage }),
  },
];
