import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { onboardingService } from '../services/onboarding.service';
import type { OnboardingState } from '../types/onboarding.types';

export const onboardingKeys = {
  all: ['onboarding'] as const,
  wizard: () => [...onboardingKeys.all, 'wizard'] as const,
};

export function useOnboardingWizard() {
  return useQuery({
    queryKey: onboardingKeys.wizard(),
    queryFn: ({ signal }) => onboardingService.getOnboardingState(signal),
  });
}

/** `useSaveOnboarding().mutate(() => onboardingService.skipStep(4))` */
export function useSaveOnboarding() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (save: () => Promise<OnboardingState>) => save(),
    onSuccess: (next) => {
      qc.setQueryData(onboardingKeys.wizard(), next);
      // The menu shows the name of the business.
      void qc.invalidateQueries({ queryKey: ['organizations'] });
    },
  });
}
