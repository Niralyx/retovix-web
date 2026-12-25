import { api, type ApiAnswer } from '@/services/api';
import type { OnboardingState } from '../types/onboarding.types';

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;

/** Every change answers with the whole setup. */
export const onboardingService = {
  getOnboardingState: (signal?: AbortSignal) => data(api.get<ApiAnswer<OnboardingState>>('/tenant/onboarding', { signal })),
  skipStep: (step: number) => data(api.post<ApiAnswer<OnboardingState>>('/tenant/onboarding/skip', { step })),
};
