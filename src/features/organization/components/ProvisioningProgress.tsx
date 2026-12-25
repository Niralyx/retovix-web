import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, CircleAlert, Database, Loader2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Alert } from '@/components/ui/alert';
import { Progress } from '@/components/ui/loader';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { organizationKeys, organizationService } from '../services/organization.service';
import type { Provisioning } from '../types/organization.types';

const POLL_MS = 1000;

interface ProvisioningProgressProps {
  /** Answer of the request that created the business. */
  started: Provisioning;
  onReady: (ready: Provisioning) => void;
}

/** Shows the server's own steps until the business is ready. */
export function ProvisioningProgress({ started, onReady }: ProvisioningProgressProps) {
  const { data, error } = useQuery({
    queryKey: organizationKeys.provisioning(started.tenantId),
    queryFn: ({ signal }) => organizationService.provisioning(started.tenantId, signal),
    initialData: started,
    // Keeps asking after a failure too: the server tries again by itself.
    meta: { quiet: true },
    refetchInterval: ({ state }) => (state.data?.status === 'active' ? false : POLL_MS),
  });
  const { steps, status } = data;
  const done = steps.filter((step) => step.state === 'done').length;
  const running = steps.find((step) => step.state === 'running') ?? steps.find((step) => step.state !== 'done');

  const opened = useRef(false);
  useEffect(() => {
    if (status !== 'active' || opened.current) return;
    opened.current = true;
    onReady(data);
  }, [status, data, onReady]);

  return (
    <div className="mt-8 rounded-md border border-line bg-page p-6">
      <div className="flex items-center gap-2.5">
        <Database aria-hidden className="size-5 text-primary" />
        <h2 className="text-base font-semibold text-foreground">Creating your Retovix workspace...</h2>
      </div>
      <div className="mt-4">
        <Progress label={running?.label ?? 'Opening your workspace'} value={steps.length ? Math.round((done / steps.length) * 100) : 0} showValue />
      </div>
      {error && <Alert variant="warning" className="mt-4">{getErrorMessage(error)}</Alert>}
      {status === 'provisioning_failed' && (
        <Alert variant="error" className="mt-4">
          We could not finish the setup. Your details are saved. Please contact support@retovix.com.
        </Alert>
      )}
      <ul className="mt-5 space-y-2.5">
        {steps.map(({ code, label, state }) => (
          <li
            key={code}
            className={cn(
              'flex items-center gap-2.5 rounded-md border bg-surface px-3.5 py-2.5 text-sm',
              state === 'running' ? 'border-primary font-medium text-foreground' : 'border-line text-muted',
            )}
          >
            {state === 'done' ? (
              <CheckCircle2 aria-hidden className="size-4 shrink-0 text-success" />
            ) : state === 'failed' ? (
              <CircleAlert aria-hidden className="size-4 shrink-0 text-danger" />
            ) : (
              <Loader2 aria-hidden className={cn('size-4 shrink-0', state === 'running' ? 'animate-spin text-primary' : 'text-muted')} />
            )}
            <span>{label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
