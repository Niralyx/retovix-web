import { appConfig } from '@/config/app.config';
import { cn } from '@/lib/cn';

/** The R on its tile, beside the name in two lines. */
export function AppLogo({ compact = false, inverted = false, className }: { compact?: boolean; inverted?: boolean; className?: string }) {
  const isOwner = /owner/i.test(appConfig.name);
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-2.5', className)}>
      <svg aria-hidden="true" viewBox="0 0 48 48" className={cn('shrink-0', compact ? 'size-8' : 'size-9')}>
        <rect width="48" height="48" rx="7" className="fill-brand" />
        <path
          d="M 16 37 L 16 14 A 3 3 0 0 1 19 11 L 26.5 11 A 7 7 0 0 1 26.5 25 L 16 25 M 25.5 25 L 34 37"
          fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="stroke-on-ink"
        />
      </svg>
      <span className={compact ? 'sr-only' : 'flex h-9 min-w-0 flex-col justify-between py-[2px]'}>
        <span className={cn('truncate text-[11px] leading-none font-semibold tracking-tight', inverted ? 'text-on-ink/75' : 'text-foreground/75')}>
          Retovix
        </span>
        <span className={cn('truncate text-[19px] leading-none font-extrabold tracking-tight', inverted ? 'text-on-ink' : 'text-foreground')}>
          {isOwner ? 'OWNER' : 'POS'}
        </span>
      </span>
    </span>
  );
}
