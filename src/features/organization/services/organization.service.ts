import { toAuthUser, type ApiAccount } from '@/features/auth/services/auth.service';
import { api, type ApiAnswer } from '@/services/api';
import type { OpenBusiness } from '@/services/session';
import type {
  BusinessSetupInput, Organization, Plan, Provisioning, SignupInput, Subscription, Verification,
} from '../types/organization.types';

const open = { skipAuth: true } as const;
const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;

// The only file to change for other endpoints.
export const organizationService = {
  signUp: (input: SignupInput) => data(api.post<ApiAnswer<Verification>>('/organization/auth/signup', input, open)),
  resendCode: (verificationId: string) => data(api.post<ApiAnswer<Verification>>('/organization/auth/resend-otp', { verificationId }, open)),
  async verifyEmail(verificationId: string, code: string) {
    const { accessToken, user } = await data(
      api.post<ApiAnswer<{ accessToken: string; user: ApiAccount }>>('/organization/auth/verify-email', { verificationId, code }, open),
    );
    return { accessToken, user: toAuthUser(user) };
  },
  forgotPassword: (email: string) => api.post<void>('/organization/auth/forgot-password', { email }, open),
  resetPassword: (token: string, password: string) => api.post<void>('/organization/auth/reset-password', { token, password }, open),

  /** `requestKey` makes sending the same form twice create one business. */
  create: (input: BusinessSetupInput, requestKey: string) =>
    data(api.post<ApiAnswer<Provisioning>>('/organizations', input, { headers: { 'Idempotency-Key': requestKey } })),
  provisioning: (id: string, signal?: AbortSignal) => data(api.get<ApiAnswer<Provisioning>>(`/organizations/${id}/provisioning`, { signal })),
  list: async (signal?: AbortSignal) => (await data(api.get<ApiAnswer<{ tenants: Organization[] }>>('/organizations', { signal }))).tenants,
  /** A token for this business. */
  open: (tenantId: string) =>
    data(api.post<ApiAnswer<{ accessToken: string; tenant: OpenBusiness }>>('/organization/auth/select-tenant', { tenantId })),

  plans: (signal?: AbortSignal) => data(api.get<ApiAnswer<Plan[]>>('/organization/plans', { signal, ...open })),
  changePlan: (id: string, plan: Pick<Subscription, 'plan' | 'billing'>) =>
    data(api.patch<ApiAnswer<Subscription>>(`/organizations/${id}/subscription`, plan)),
};

export const organizationKeys = {
  list: ['organizations'] as const,
  provisioning: (id: string) => ['organizations', id, 'provisioning'] as const,
  plans: ['organization-plans'] as const,
};
