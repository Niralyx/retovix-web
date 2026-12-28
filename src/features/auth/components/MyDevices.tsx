import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Monitor, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { useConfirm } from '@/components/shared/confirm';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import { accountService } from '../services/account.service';
import { deviceName, isPhone } from '../utils/device-name';

const KEY = ['my-devices'];
const SHOWN = 5;

/** Where the person is signed in. Signing a device out works at once. */
export function MyDevices() {
  const client = useQueryClient();
  const confirm = useConfirm();
  const [all, setAll] = useState(false);
  const devices = useQuery({ queryKey: KEY, queryFn: ({ signal }) => accountService.devices(signal), staleTime: 0 });
  const signOut = useMutation({
    mutationFn: accountService.signOutDevice,
    onSuccess: () => void toast.success('The device is signed out.'),
    onError: (error) => void toast.error(getErrorMessage(error)),
    // Also after an error: it may have signed out by itself.
    onSettled: () => client.invalidateQueries({ queryKey: KEY }),
  });
  const signOutOthers = () => void confirm({
    title: 'Sign out all other devices?', message: 'This device stays signed in. On the others you need your password again.', confirmLabel: 'Sign Out Others', variant: 'danger',
    onConfirm: async () => {
      await accountService.signOutOthers();
      await client.invalidateQueries({ queryKey: KEY });
      toast.success('All other devices are signed out.');
    },
  });
  return (
    <AsyncView data={devices.data} isLoading={devices.isLoading} error={devices.error && getErrorMessage(devices.error)} onRetry={() => void devices.refetch()}>
      {(list) => (
        <div className="flex flex-col items-start gap-4">
          {list.length > 2 && <Button variant="outline" onClick={signOutOthers}>Sign Out All Others</Button>}
          <ul aria-label="My devices" className="w-full divide-y divide-line border-y border-line">
            {[...list].sort((a, b) => Number(b.current) - Number(a.current)).slice(0, all ? undefined : SHOWN).map(({ id, current, userAgent, ip, lastUsedAt }) => {
              const [name, Icon] = [deviceName(userAgent), isPhone(userAgent) ? Smartphone : Monitor];
              return (
                <li key={id} className="flex items-center gap-3 py-3">
                  <Icon aria-hidden className="size-5 shrink-0 text-muted" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="flex flex-wrap items-center gap-2 font-medium">{name}{current && <Badge variant="success" size="sm">This device</Badge>}</p>
                    <p className="mt-0.5 text-xs break-words text-muted">{[!current && `Last used ${formatMoment(lastUsedAt)}`, ip && `Address ${ip}`].filter(Boolean).join(' · ')}</p>
                  </div>
                  {!current && <Button variant="outline" size="sm" aria-label={`Sign out ${name}, last used ${formatMoment(lastUsedAt)}`} disabled={signOut.isPending} isLoading={signOut.isPending && signOut.variables === id} onClick={() => signOut.mutate(id)}>Sign Out</Button>}
                </li>
              );
            })}
          </ul>
          {list.length > SHOWN && !all && <Button variant="ghost" onClick={() => setAll(true)}>{`Show all ${list.length} devices`}</Button>}
        </div>
      )}
    </AsyncView>
  );
}
