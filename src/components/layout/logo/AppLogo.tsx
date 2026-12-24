import { appConfig } from '@/config/app.config';
import { cn } from '@/lib/cn';

/** Retovix POS geometric mark (Black frame + Red R) and stacked brand lockup. */
export function AppLogo({ compact = false, className }: { compact?: boolean; className?: string }) {
  const isOwner = /owner/i.test(appConfig.name);
  return (
    <span className={cn('flex min-w-0 items-center gap-2.5', className)}>
      <svg aria-hidden viewBox="0 0 64 64" className="size-8 shrink-0">
        <g fill="none" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M 33 55 L 17 55 A 10 10 0 0 1 7 45 L 7 17 A 10 10 0 0 1 17 7 L 45 7 A 10 10 0 0 1 55 17 L 55 30"
            className="stroke-foreground"
          />
          <path
            d="M 22 44 L 22 21 A 3 3 0 0 1 25 18 L 36 18 A 7.5 7.5 0 0 1 43.5 25.5 L 43.5 26 A 7.5 7.5 0 0 1 36 33.5 L 22 33.5"
            className="stroke-primary"
          />
          <path d="M 35 33.5 L 55 55" className="stroke-primary" />
        </g>
      </svg>
      <span className={compact ? 'sr-only' : 'flex min-w-0 flex-col leading-none'}>
        <span className="truncate text-[11px] font-medium tracking-tight text-muted">Retovix</span>
        <span className="truncate text-lg font-extrabold tracking-tight text-foreground">
          {isOwner ? 'OWNER' : 'POS'}
        </span>
      </span>
    </span>
  );
}
