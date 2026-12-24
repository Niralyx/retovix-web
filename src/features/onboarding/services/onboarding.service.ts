import { api, unwrapData } from '@/services/api';
import type {
  OnboardingState,
  StaffInviteRow,
  TenantMembership,
  TenantsOverview,
} from '../types/onboarding.types';

export const onboardingService = {
  async listMyTenants(signal?: AbortSignal): Promise<TenantsOverview> {
    const res = await api.get<TenantsOverview | { data: TenantsOverview }>('/organizations', { signal });
    return unwrapData(res);
  },

  async selectTenant(tenantId: string): Promise<{ tenant: TenantMembership }> {
    const res = await api.post<{ tenant: TenantMembership } | { data: { tenant: TenantMembership } }>(
      '/auth/select-tenant',
      { tenantId },
    );
    return unwrapData(res);
  },

  async acceptInvitation(token: string): Promise<{ tenant: TenantMembership }> {
    const res = await api.post<{ tenant: TenantMembership } | { data: { tenant: TenantMembership } }>(
      '/invitations/accept',
      { token },
    );
    return unwrapData(res);
  },

  async getOnboardingState(signal?: AbortSignal): Promise<OnboardingState> {
    const res = await api.get<OnboardingState | { data: OnboardingState }>('/tenant/onboarding', { signal });
    return unwrapData(res);
  },

  async saveOnboarding(patch: Partial<OnboardingState>): Promise<OnboardingState> {
    const res = await api.patch<OnboardingState | { data: OnboardingState }>('/tenant/onboarding', patch);
    return unwrapData(res);
  },

  async toggleModule(code: string, enabled: boolean): Promise<void> {
    await api.put('/tenant/modules/' + encodeURIComponent(code), { enabled });
  },

  async sendTestEmail(toEmail: string): Promise<void> {
    await api.post('/tenant/email/test', { toEmail });
  },

  async sendStaffInvites(invites: StaffInviteRow[]): Promise<void> {
    await api.post('/staff/invitations', { invites });
  },
};
