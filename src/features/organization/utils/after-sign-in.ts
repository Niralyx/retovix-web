import { ROUTES } from '@/config/routes';

/** A plan button leads signed-in people to a new business with that plan, not to sign-up. */
export function afterSignIn(search: string) {
  return new URLSearchParams(search).has('plan') ? `${ROUTES.setupBusiness}${search}` : ROUTES.openOrganization;
}
