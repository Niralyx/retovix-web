import { appConfig } from '@/config/app.config';
import { cn } from '@/lib/cn';

/** Retovix POS geometric mark (Black frame + Red R) matched cleanly to two-line typography. */
export function AppLogo({ compact = false, inverted = false, className }: { compact?: boolean; inverted?: boolean; className?: string }) {
  const isOwner = /owner/i.test(appConfig.name);
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-2.5', className)}>
      <svg aria-hidden="true" viewBox="0 0 48 48" className={cn('shrink-0', compact ? 'size-8' : 'size-9')}>
        <g fill="none" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M 24 42 L 11 42 A 6 6 0 0 1 5 36 L 5 12 A 6 6 0 0 1 11 6 L 35 6 A 6 6 0 0 1 41 12 L 41 21"
            className={inverted ? 'stroke-surface' : 'stroke-foreground'}
          />
          <path
            d="M 17 34 L 17 16 A 2 2 0 0 1 19 14 L 27 14 A 5.5 5.5 0 0 1 32.5 19.5 L 32.5 20 A 5.5 5.5 0 0 1 27 25.5 L 17 25.5"
            className="stroke-primary"
          />
          <path d="M 26 25.5 L 41 42" className="stroke-primary" />
        </g>
      </svg>
      <span className={compact ? 'sr-only' : 'flex h-9 min-w-0 flex-col justify-between py-[2px]'}>
        <span className={cn('truncate text-[11px] leading-none font-semibold tracking-tight', inverted ? 'text-surface/75' : 'text-foreground/75')}>
          Retovix
        </span>
        <span className={cn('truncate text-[19px] leading-none font-extrabold tracking-tight', inverted ? 'text-surface' : 'text-foreground')}>
          {isOwner ? 'OWNER' : 'POS'}
        </span>
      </span>
    </span>
  );
}
