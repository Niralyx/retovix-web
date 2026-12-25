import { api, type ApiAnswer } from '@/services/api';
import type { OnboardingState, TenantsOverview } from '../types/onboarding.types';

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;

/** Every change answers with the whole setup. */
export const onboardingService = {
  listMyTenants: (signal?: AbortSignal) => data(api.get<ApiAnswer<TenantsOverview>>('/organizations', { signal })),
  getOnboardingState: (signal?: AbortSignal) => data(api.get<ApiAnswer<OnboardingState>>('/tenant/onboarding', { signal })),
  /** Codes of the modules that are on. */
  saveModules: (enabled: string[]) => data(api.put<ApiAnswer<OnboardingState>>('/tenant/onboarding/modules', { enabled })),
  skipStep: (step: number) => data(api.post<ApiAnswer<OnboardingState>>('/tenant/onboarding/skip', { step })),
};
