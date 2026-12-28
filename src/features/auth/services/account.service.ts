import { api, type ApiAnswer } from '@/services/api';

export interface Profile {
  name: string;
  phone: string;
}

export interface Device {
  id: string;
  /** The one that asks. */
  current: boolean;
  userAgent: string;
  ip: string;
  signedInAt: string;
  lastUsedAt: string;
}

export const accountService = {
  devices: async (signal?: AbortSignal) => (await api.get<ApiAnswer<Device[]>>('/organization/auth/sessions', { signal })).data,
  signOutDevice: (id: string) => api.delete(`/organization/auth/sessions/${id}`),
  signOutOthers: () => api.delete('/organization/auth/sessions'),
  saveProfile: async (profile: Partial<Profile>) => (await api.patch<ApiAnswer<Profile>>('/organization/account', profile)).data,
  changePassword: (currentPassword: string, password: string) => api.post('/organization/auth/change-password', { currentPassword, password }),
};
