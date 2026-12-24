import type { RouteObject } from 'react-router-dom';
import { ROUTES } from '@/config/routes';

/** Login and the other pages for people who are not signed in. */
export const authRoutes: RouteObject[] = [
  { path: ROUTES.login, lazy: async () => ({ Component: (await import('@/features/auth/pages/LoginPage')).LoginPage }) },
  { path: ROUTES.register, lazy: async () => ({ Component: (await import('@/features/auth/pages/RegisterPage')).RegisterPage }) },
  { path: ROUTES.verifyEmail, lazy: async () => ({ Component: (await import('@/features/auth/pages/VerifyEmailPage')).VerifyEmailPage }) },
  { path: ROUTES.forgotPassword, lazy: async () => ({ Component: (await import('@/features/auth/pages/ForgotPasswordPage')).ForgotPasswordPage }) },
  { path: ROUTES.resetPassword, lazy: async () => ({ Component: (await import('@/features/auth/pages/ResetPasswordPage')).ResetPasswordPage }) },
];
