// Every path in the app. Never write a path as a string elsewhere.
export const ROUTES = {
  home: '/',
  login: '/login',
  acceptInvite: '/invitations/accept',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  selectBusiness: '/select-business',
  onboarding: '/onboarding',
  profile: '/profile',
  notifications: '/notifications',
  settings: '/settings',
} as const;
