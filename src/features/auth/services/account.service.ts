import { api } from '@/services/api';

// The only file to change for other endpoints.
export const accountService = {
  changePassword: (current: string, password: string) => api.post<void>('/organization/auth/change-password', { current, password }),
};
