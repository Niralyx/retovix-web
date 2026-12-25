import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';

/** True for the owner while the shop is being set up: forms then lead back to the checklist. */
export function useSettingUp() {
  const organization = useCurrentOrganization();
  return organization?.onboardingCompleted === false && organization.permissions.includes('business.manage');
}
