import type { RouteObject } from 'react-router-dom';
import { ROUTES } from '@/config/routes';

/** Login and password/invite pages for people who are not signed in. */
export const authRoutes: RouteObject[] = [
  { path: ROUTES.login, lazy: async () => ({ Component: (await import('@/features/auth/pages/LoginPage')).LoginPage }) },
  { path: ROUTES.acceptInvite, lazy: async () => ({ Component: (await import('@/features/auth/pages/AcceptInvitePage')).AcceptInvitePage }) },
  { path: ROUTES.forgotPassword, lazy: async () => ({ Component: (await import('@/features/auth/pages/ForgotPasswordPage')).ForgotPasswordPage }) },
  { path: ROUTES.resetPassword, lazy: async () => ({ Component: (await import('@/features/auth/pages/ResetPasswordPage')).ResetPasswordPage }) },
];
