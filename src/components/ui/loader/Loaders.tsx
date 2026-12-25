import { useEffect, useState } from 'react';
import { uiText } from '@/constants/ui-text';
import { cn } from '@/lib/cn';
import { ScanLoader } from './ScanLoader';

function SlowNote({ after = 10_000 }: { after?: number }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), after);
    return () => clearTimeout(timer);
  }, [after]);
  return slow ? <p className="text-sm text-muted">{uiText.slow}</p> : null;
}

interface LoaderProps {
  label?: string;
  className?: string;
}

/** App start and session restore. */
export function PageLoader({ label = uiText.loading, className }: LoaderProps) {
  return (
    <div className={cn('flex min-h-dvh flex-col items-center justify-center gap-3', className)}>
      <ScanLoader size="lg" label={label} />
      <SlowNote />
    </div>
  );
}

/** The page, a card or a panel while its data comes from the API. */
export function SectionLoader({ label = uiText.loading, className }: LoaderProps) {
  return (
    <div className={cn('flex min-h-40 flex-col items-center justify-center gap-3 p-6', className)}>
      <ScanLoader label={label} />
      <SlowNote />
    </div>
  );
}

interface ProgressProps {
  label: string;
  /** 0 to 100. Leave out when unknown. */
  value?: number;
  variant?: 'primary' | 'success' | 'warning' | 'danger';
  showValue?: boolean;
  className?: string;
}

const bars = { primary: 'bg-primary', success: 'bg-success', warning: 'bg-warning', danger: 'bg-danger' };

export function Progress({ label, value, variant = 'primary', showValue, className }: ProgressProps) {
  const percent = value === undefined ? undefined : Math.round(Math.min(100, Math.max(0, value)));
  return (
    <div className={className}>
      {showValue && (
        <div aria-hidden className="flex justify-between pb-1 text-sm">
          <span>{label}</span>
          {percent !== undefined && <span className="tabular-nums">{percent}%</span>}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 overflow-hidden rounded-md bg-line"
      >
        <div
          // scan-ok: one small bar with nothing inside
          className={cn('h-full transition-[width] duration-150', bars[variant], percent === undefined && 'w-1/3 animate-indeterminate')}
          style={percent === undefined ? undefined : { width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
