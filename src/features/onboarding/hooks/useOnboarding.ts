import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { onboardingService } from '../services/onboarding.service';
import type { OnboardingStep, StaffInviteRow } from '../types/onboarding.types';

export const onboardingKeys = {
  all: ['onboarding'] as const,
  tenants: () => [...onboardingKeys.all, 'tenants'] as const,
  wizard: () => [...onboardingKeys.all, 'wizard'] as const,
};

export function useMyTenants() {
  return useQuery({
    queryKey: onboardingKeys.tenants(),
    queryFn: ({ signal }) => onboardingService.listMyTenants(signal),
  });
}

export function useOnboardingWizard() {
  return useQuery({
    queryKey: onboardingKeys.wizard(),
    queryFn: ({ signal }) => onboardingService.getOnboardingState(signal),
  });
}

export function useSaveOnboarding() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: OnboardingStep | { skip: number }) =>
      'skip' in input ? onboardingService.skipStep(input.skip) : onboardingService.saveStep(input),
    onSuccess: (next) => {
      qc.setQueryData(onboardingKeys.wizard(), next);
      void qc.invalidateQueries({ queryKey: onboardingKeys.tenants() });
    },
  });
}

export function useSendTestEmail() {
  return useMutation({
    mutationFn: (toEmail: string) => onboardingService.sendTestEmail(toEmail),
  });
}

export function useSendStaffInvites() {
  return useMutation({
    mutationFn: (invites: StaffInviteRow[]) => onboardingService.sendStaffInvites(invites),
  });
}
