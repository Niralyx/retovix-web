import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { onboardingService } from '../services/onboarding.service';
import type { OnboardingState, StaffInviteRow } from '../types/onboarding.types';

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

export function useSelectTenant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (tenantId: string) => onboardingService.selectTenant(tenantId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: onboardingKeys.wizard() });
    },
  });
}

export function useAcceptInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (token: string) => onboardingService.acceptInvitation(token),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: onboardingKeys.tenants() });
    },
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
    mutationFn: (patch: Partial<OnboardingState>) => onboardingService.saveOnboarding(patch),
    onSuccess: (next) => {
      qc.setQueryData(onboardingKeys.wizard(), next);
      void qc.invalidateQueries({ queryKey: onboardingKeys.tenants() });
    },
  });
}

export function useToggleModule() {
  return useMutation({
    mutationFn: ({ code, enabled }: { code: string; enabled: boolean }) => onboardingService.toggleModule(code, enabled),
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
