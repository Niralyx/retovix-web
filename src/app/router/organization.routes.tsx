import { redirect, type RouteObject } from 'react-router-dom';
import { PageLoader } from '@/components/ui/loader';
import { ROUTES } from '@/config/routes';
import { GuestRoute, ProtectedRoute } from '@/features/auth';
import { afterSignIn } from '@/features/organization/utils/after-sign-in';

const pages = () => import('@/features/organization');

/** Sign-up, sign-in, business setup and plan of a customer company. */
export const organizationRoutes: RouteObject[] = [
  {
    element: <GuestRoute loader={<PageLoader />} signedInPath={afterSignIn} />,
    children: [
      { path: ROUTES.signup, lazy: async () => ({ Component: (await pages()).OrganizationSignupPage }) },
      { path: ROUTES.login, lazy: async () => ({ Component: (await pages()).OrganizationLoginPage }) },
      { path: ROUTES.forgotPassword, lazy: async () => ({ Component: (await pages()).OrganizationForgotPasswordPage }) },
    ],
  },
  // Open to everyone: verifying signs the person in on this page, and a reset link also works while signed in.
  { path: ROUTES.verifyEmail, lazy: async () => ({ Component: (await pages()).OrganizationVerifyEmailPage }) },
  { path: ROUTES.resetPassword, lazy: async () => ({ Component: (await pages()).OrganizationResetPasswordPage }) },
  {
    element: <ProtectedRoute loader={<PageLoader />} loginPath={ROUTES.login} />,
    children: [
      { path: ROUTES.setupBusiness, lazy: async () => ({ Component: (await pages()).BusinessSetupPage }) },
      { path: ROUTES.openOrganization, lazy: async () => ({ Component: (await pages()).OpenOrganizationPage }) },
      { path: ROUTES.organizations, lazy: async () => ({ Component: (await pages()).OrganizationsPage }) },
      { path: ROUTES.billing, lazy: async () => ({ Component: (await pages()).OrganizationBillingPage }) },
    ],
  },
  // Old addresses.
  { path: '/login', loader: () => redirect(ROUTES.login) },
  { path: '/select-business', loader: () => redirect(ROUTES.organizations) },
];
