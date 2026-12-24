import { api, type ApiAnswer } from '@/services/api';
import type { OnboardingState, OnboardingStep, StaffInviteRow, TenantsOverview } from '../types/onboarding.types';

const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;

/** The address and body of each step. */
function request(input: OnboardingStep): [path: string, body: unknown] {
  switch (input.step) {
    case 1: return ['business-details', input.values];
    case 2: {
      const { currency, timezone, taxEnabled, taxName, taxRatePercent, taxInclusive } = input.values;
      return ['currency-tax', { currency, timezone, taxEnabled, taxName, taxRatePercent, taxInclusive }];
    }
    case 3: return ['branch', { ...input.values, branchPhone: input.values.branchPhone ?? '' }];
    case 4: return ['modules', { enabled: input.values.filter((m) => m.enabled).map((m) => m.code) }];
    case 5: return ['catalog', input.values];
    case 6: return ['opening-stock', input.values];
    case 7: return ['email-sender', input.values];
    case 8: return ['staff-invites', input.values];
  }
}

export const onboardingService = {
  listMyTenants: (signal?: AbortSignal) => data(api.get<ApiAnswer<TenantsOverview>>('/organizations', { signal })),
  getOnboardingState: (signal?: AbortSignal) => data(api.get<ApiAnswer<OnboardingState>>('/tenant/onboarding', { signal })),
  saveStep(input: OnboardingStep) {
    const [path, body] = request(input);
    return data(api.put<ApiAnswer<OnboardingState>>(`/tenant/onboarding/${path}`, body));
  },
  skipStep: (step: number) => data(api.post<ApiAnswer<OnboardingState>>('/tenant/onboarding/skip', { step })),

  async sendTestEmail(toEmail: string): Promise<void> {
    await api.post('/tenant/email/test', { toEmail });
  },
  async sendStaffInvites(invites: StaffInviteRow[]): Promise<void> {
    await api.post('/staff/invitations', { invites });
  },
};
