// Every path in the app. Never write a path as a string elsewhere.
export const ROUTES = {
  home: '/',
  // The public site links to these: change them there too (its src/config/app-links.ts).
  signup: '/organization/signup',
  login: '/organization/login',
  setupBusiness: '/organization/setup',
  organizations: '/organizations',
  // The API writes these into emails.
  forgotPassword: '/organization/forgot-password',
  resetPassword: '/organization/reset-password',
  verifyEmail: '/organization/verify-email',
  openOrganization: '/organization/open',
  billing: '/organization/billing/:organizationId',
  acceptInvite: '/invitations/accept',
  selectBusiness: '/select-business',
  onboarding: '/onboarding',
  profile: '/profile',
  notifications: '/notifications',
  settings: '/settings',
} as const;
