import { api, type ApiAnswer } from '@/services/api';
import type { OnboardingState, StaffInviteRow, TenantsOverview } from '../types/onboarding.types';

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;

/** Every change answers with the whole setup. */
export const onboardingService = {
  listMyTenants: (signal?: AbortSignal) => data(api.get<ApiAnswer<TenantsOverview>>('/organizations', { signal })),
  getOnboardingState: (signal?: AbortSignal) => data(api.get<ApiAnswer<OnboardingState>>('/tenant/onboarding', { signal })),
  /** Codes of the modules that are on. */
  saveModules: (enabled: string[]) => data(api.put<ApiAnswer<OnboardingState>>('/tenant/onboarding/modules', { enabled })),
  /** Keeps the list. The API does not send invitations yet. */
  saveInvites: (invites: StaffInviteRow[]) => data(api.put<ApiAnswer<OnboardingState>>('/tenant/onboarding/staff-invites', { invites })),
  skipStep: (step: number) => data(api.post<ApiAnswer<OnboardingState>>('/tenant/onboarding/skip', { step })),
};
