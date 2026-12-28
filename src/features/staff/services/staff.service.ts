import { toAuthUser, type ApiAccount } from '@/features/auth/services/auth.service';
import { api, type ApiAnswer } from '@/services/api';

/** Null: all stores. */
export type Stores = string[] | null;
export interface StaffAccess {
  role: string;
  branchIds: Stores;
}
interface Listed extends StaffAccess {
  id: string;
  email: string;
  roleName: string;
  changeable: boolean;
}
export interface Member extends Listed {
  name: string;
  self: boolean;
}
export interface StaffInvitation extends Listed {
  invitedBy: string;
  expiresAt: string;
  expired: boolean;
}
export interface Staff {
  members: Member[];
  invitations: StaffInvitation[];
  /** The roles and stores that this person may give. */
  roles: { code: string; name: string; description: string }[];
  branches: { id: string; name: string }[];
  allBranches: boolean;
  /** People and open invitations. `most` is null without a limit. */
  places: { used: number; most: number | null; planName: string };
}
export interface Roles {
  permissions: { code: string; name: string }[];
  roles: { code: string; name: string; description: string; permissions: string[]; included: boolean }[];
}
export interface InvitationInfo {
  businessName: string;
  email: string;
  roleName: string;
  invitedBy: string;
  hasAccount: boolean;
}

const open = { skipAuth: true } as const;
const data = async <T>(answer: Promise<ApiAnswer<T>>) => (await answer).data;

/** Every change answers with the whole list. */
export const staffService = {
  list: (signal?: AbortSignal) => data(api.get<ApiAnswer<Staff>>('/tenant/staff', { signal })),
  roles: (signal?: AbortSignal) => data(api.get<ApiAnswer<Roles>>('/tenant/roles', { signal })),
  invite: (invites: (StaffAccess & { email: string })[]) => data(api.post<ApiAnswer<Staff>>('/tenant/staff/invitations', { invites })),
  resend: (id: string) => data(api.post<ApiAnswer<Staff>>(`/tenant/staff/invitations/${id}/resend`)),
  withdraw: (id: string) => data(api.delete<ApiAnswer<Staff>>(`/tenant/staff/invitations/${id}`)),
  change: (id: string, access: StaffAccess) => data(api.put<ApiAnswer<Staff>>(`/tenant/staff/${id}`, access)),
  remove: (id: string) => data(api.delete<ApiAnswer<Staff>>(`/tenant/staff/${id}`)),

  /** For the person who was invited, with the secret of the emailed link. */
  invitation: (token: string, signal?: AbortSignal) => data(api.post<ApiAnswer<InvitationInfo>>('/invitations/view', { token }, { ...open, signal })),
  async accept(input: { token: string; password: string; name?: string; terms?: boolean }) {
    const { user, ...rest } = await data(api.post<ApiAnswer<{ accessToken: string; user: ApiAccount; tenantId: string }>>('/invitations/accept', input, open));
    return { ...rest, user: toAuthUser(user) };
  },
};
