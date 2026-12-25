import { cn } from '@/lib/cn';

/** Place and width of the bars of the code, in 96 × 40. */
const BARS = [[0, 3], [6, 1.5], [10, 5], [18, 2], [23, 1.5], [28, 4], [35, 2], [40, 6], [49, 1.5], [53, 3], [59, 5], [67, 1.5], [71, 2], [76, 4], [83, 1.5], [87, 3], [93, 3]] as const;

function Bars({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 96 40" fill="currentColor" className={cn('absolute inset-0 size-full', className)}>
      {BARS.map(([x, width]) => <rect key={x} x={x} width={width} height="40" />)}
    </svg>
  );
}

const sizes = { md: 'h-10 w-24', lg: 'h-14 w-34' };

/** Our sign for "the data is on its way": a barcode that is being read. */
export function ScanLoader({ size = 'md', label }: { size?: keyof typeof sizes; label: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3">
      <span aria-hidden className={cn('relative block', sizes[size])}>
        <Bars className="text-control-line/50" />
        <Bars className="animate-scan-read text-primary" />
        <span className="absolute inset-0 animate-scan-line"><span className="absolute -inset-y-1.5 left-0 w-0.5 bg-primary" /></span>
      </span>
      <span className="text-sm text-muted">{label}</span>
    </div>
  );
}
