import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** A card that comes out of a bill printer. */
export const PrintedCard = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('w-full max-w-[26rem]', className)}>
    <div aria-hidden className="flex h-9 items-center justify-between rounded-md border border-on-ink/25 bg-ink px-4">
      <span className="h-1.5 w-24 rounded-md bg-on-ink/20" />
      <span className="flex gap-1.5"><span className="size-2 rounded-full bg-accent" /><span className="size-2 rounded-full bg-on-ink/30" /></span>
    </div>
    {/* Covers the slot, so that the paper seems to come from inside. */}
    <div aria-hidden className="mx-2 -mt-1.5 h-1.5 bg-black" />
    <div className="receipt-edge mx-4 bg-surface text-foreground"><div className="px-5 pt-5 pb-7 sm:px-6">{children}</div></div>
  </div>
);
