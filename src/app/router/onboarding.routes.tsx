import type { RouteObject } from 'react-router-dom';
import { ROUTES } from '@/config/routes';

/** Workspace selection and 8-step shop setup for admin-provisioned businesses. */
export const onboardingRoutes: RouteObject[] = [
  {
    path: ROUTES.selectBusiness,
    lazy: async () => ({ Component: (await import('@/features/onboarding/pages/SelectBusinessPage')).SelectBusinessPage }),
  },
  {
    path: ROUTES.onboarding,
    lazy: async () => ({ Component: (await import('@/features/onboarding/pages/OnboardingWizardPage')).OnboardingWizardPage }),
  },
];
