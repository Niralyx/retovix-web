import { api } from '@/services/api';

export interface AcceptInviteInput {
  token: string;
  name: string;
  password: string;
}

const open = { skipAuth: true } as const;

// The only file to change for other endpoints.
export const accountService = {
  acceptInvitation: (input: AcceptInviteInput) => api.post<void>('/invitations/accept', input, open),
  forgotPassword: (email: string) => api.post<void>('/organization/auth/forgot-password', { email }, open),
  resetPassword: (token: string, password: string) => api.post<void>('/organization/auth/reset-password', { token, password }, open),
  changePassword: (current: string, password: string) => api.post<void>('/organization/auth/change-password', { current, password }),
};
