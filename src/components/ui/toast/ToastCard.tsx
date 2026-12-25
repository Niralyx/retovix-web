import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { uiText } from '@/constants/ui-text';
import { cn } from '@/lib/cn';
import { Button, IconButton } from '../button';
import { Spinner } from '../loader';
import type { ToastOptions, ToastType } from './toast';

const looks = {
  success: { icon: CircleCheck, tone: 'text-success', bar: 'bg-success' },
  error: { icon: CircleAlert, tone: 'text-danger', bar: 'bg-danger' },
  warning: { icon: TriangleAlert, tone: 'text-warning', bar: 'bg-warning' },
  info: { icon: Info, tone: 'text-info', bar: 'bg-info' },
};

interface ToastCardProps extends Pick<ToastOptions, 'icon'> {
  type: ToastType;
  message: string;
  description: string | undefined;
  action: ToastOptions['action'];
  count: number;
  duration: number;
  onClose: () => void;
}

/** Dark in both looks, so it stands out from the page. The line below runs out with its time. */
export function ToastCard({ type, message, description, action, icon, count, duration, onClose }: ToastCardProps) {
  const look = type === 'loading' ? null : looks[type];
  return (
    <div role={type === 'error' ? 'alert' : undefined} data-theme="dark" className="relative flex w-full items-start gap-3 overflow-hidden rounded-md border border-line bg-ink p-3 text-sm text-foreground">
      {icon ?? (look ? <look.icon aria-hidden className={cn('mt-0.5 size-4 shrink-0', look.tone)} /> : <Spinner className="mt-0.5" />)}
      <div className="min-w-0 flex-1">
        <p className="font-medium break-words">
          {message}
          {count > 1 && <span className="text-muted"> ({count})</span>}
        </p>
        {description && <p className="break-words text-muted">{description}</p>}
        {action && <Button size="sm" variant="outline" className="mt-2" onClick={() => { action.onClick(); onClose(); }}>{action.label}</Button>}
      </div>
      {look && <IconButton icon={X} size="sm" className="-m-1" label={uiText.dismiss} onClick={onClose} />}
      {look && Number.isFinite(duration) && (
        <span key={count} aria-hidden className={cn('toast-time absolute inset-x-0 bottom-0 h-0.5 origin-left', look.bar)} style={{ animationDuration: `${duration}ms` }} />
      )}
    </div>
  );
}
