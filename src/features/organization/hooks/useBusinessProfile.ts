import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { organizationKeys, organizationService } from '../services/organization.service';
import type { BusinessProfile, BusinessProfileInput, RegionalInput } from '../types/organization.types';

export function useBusinessProfile(id: string) {
  return useQuery({ queryKey: organizationKeys.profile(id), queryFn: ({ signal }) => organizationService.profile(id, signal) });
}

export function useSaveBusinessProfile(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: BusinessProfileInput | RegionalInput) => organizationService.saveProfile(id, input),
    onSuccess: (saved: BusinessProfile) => {
      client.setQueryData(organizationKeys.profile(id), saved);
      // The menu shows the name, and saving finishes step 1 of the setup.
      void client.invalidateQueries({ queryKey: organizationKeys.list, exact: true });
      void client.invalidateQueries({ queryKey: ['onboarding'] });
    },
  });
}

/** A file replaces the logo, null removes it. */
export function useSaveLogo(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (file: File | null) => (file ? organizationService.saveLogo(id, file) : organizationService.removeLogo(id)),
    onSuccess: (saved: BusinessProfile) => client.setQueryData(organizationKeys.profile(id), saved),
  });
}
