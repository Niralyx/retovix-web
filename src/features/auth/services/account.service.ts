import { api, type ApiAnswer } from '@/services/api';

export interface Profile {
  name: string;
  phone: string;
}

export const accountService = {
  saveProfile: async (profile: Partial<Profile>) => (await api.patch<ApiAnswer<Profile>>('/organization/account', profile)).data,
  changePassword: (currentPassword: string, password: string) => api.post('/organization/auth/change-password', { currentPassword, password }),
};
