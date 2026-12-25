import { cn } from '@/lib/cn';

export interface SpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** Leave out when nearby text already says it is loading. */
  label?: string;
  className?: string;
}

const sizes = { xs: 'size-3', sm: 'size-4', md: 'size-6', lg: 'size-8' };
/** Place and width of the bars, in a square of 16. */
const BARS = [[1, 2], [5, 1.5], [8.5, 3], [13, 2]] as const;

/** Four bars of a barcode that move in turn. For buttons and fields; `SectionLoader` is for pages. */
export function Spinner({ size = 'sm', label, className }: SpinnerProps) {
  return (
    <span role={label ? 'status' : undefined} className={cn('inline-flex text-muted', className)}>
      <svg aria-hidden viewBox="0 0 16 16" fill="currentColor" className={sizes[size]}>
        {BARS.map(([x, width], n) => <rect key={x} x={x} y="1" width={width} height="14" className="origin-center animate-bar" style={{ animationDelay: `${n * 120}ms` }} />)}
      </svg>
      {label && <span className="sr-only">{label}</span>}
    </span>
  );
}
