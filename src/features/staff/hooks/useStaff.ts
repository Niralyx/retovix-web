import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { staffService, type Staff } from '../services/staff.service';

const staffKeys = { list: ['staff'] as const, roles: ['roles'] as const };

export function useStaff() {
  return useQuery({ queryKey: staffKeys.list, queryFn: ({ signal }) => staffService.list(signal) });
}

export function useRoles() {
  return useQuery({ queryKey: staffKeys.roles, queryFn: ({ signal }) => staffService.roles(signal) });
}

/** `useChangeStaff().mutateAsync(() => staffService.remove(id))` */
export function useChangeStaff() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<Staff>) => change(),
    onSuccess: (staff) => {
      client.setQueryData(staffKeys.list, staff);
      // The first invitation finishes step 8 of the setup.
      for (const queryKey of [['onboarding'], ['organizations']]) void client.invalidateQueries({ queryKey });
    },
  });
}
