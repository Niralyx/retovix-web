import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface TileFaceProps {
  /** Fills its inset studio frame. */
  picture?: ReactNode;
  /** Shown in the media header when the item has no uploaded picture. */
  monogram?: { letters: string; colorVar?: string | undefined };
  /** Category color CSS variable for the subtle dot beside the price. */
  categoryColorVar?: string | undefined;
  /** Right-side visual indicator (for example, quick-add circle on idle cards). */
  trailing?: ReactNode;
  name: string;
  price: string;
  note?: ReactNode;
  /** Leaves room at the bottom-right for the inline quantity stepper. */
  counted?: boolean;
  className?: string | undefined;
}

/** Framed studio card face with inset media canvas, category cue, bold price, and floating status badge. */
export function TileFace({ picture, monogram, categoryColorVar, trailing, name, price, note, counted, className }: TileFaceProps) {
  const hasMedia = Boolean(picture || monogram);
  return (
    <>
      {hasMedia && (
        <span
          aria-hidden
          className="relative m-1.5 mb-0 flex aspect-[3/2] w-[calc(100%-0.75rem)] items-center justify-center overflow-hidden rounded-md bg-subtle"
          style={
            !picture && monogram
              ? {
                  backgroundColor: monogram.colorVar
                    ? `color-mix(in srgb, var(${monogram.colorVar}) 14%, var(--color-surface))`
                    : 'var(--color-primary-subtle)',
                  color: monogram.colorVar ? `var(${monogram.colorVar})` : 'var(--color-primary)',
                }
              : undefined
          }
        >
          {picture ?? (
            <span className="select-none text-2xl font-bold tracking-wide">
              {monogram?.letters}
            </span>
          )}
        </span>
      )}
      <span className={cn('flex w-full flex-1 flex-col justify-between gap-0.5 px-2.5 pt-1.5 pb-2', !hasMedia && 'min-h-20 pt-2.5', className)}>
        <span className="line-clamp-2 text-sm font-semibold leading-snug tracking-tight break-words text-foreground">{name}</span>
        <span className={cn('flex min-h-8 items-center justify-between gap-2', counted && 'pe-18')}>
          <span className="inline-flex min-w-0 items-center gap-1.5">
            {categoryColorVar && !counted && (
              <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: `var(${categoryColorVar})` }} />
            )}
            <span className={cn('font-bold leading-tight whitespace-nowrap text-foreground tabular-nums', counted ? 'text-sm' : 'text-base')}>{price}</span>
          </span>
          {!counted && !hasMedia ? note : !counted && trailing}
        </span>
      </span>
      {!counted && hasMedia && note && (
        <span className="pointer-events-none absolute start-3 top-3 z-1 max-w-[calc(100%-2.5rem)]">
          {note}
        </span>
      )}
    </>
  );
}
