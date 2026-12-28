import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface TileFaceProps {
  /** Fills its box. */
  picture?: ReactNode;
  /** In the box of an item without a picture. */
  monogram?: { letters: string; colorVar?: string | undefined };
  category?: string | undefined;
  name: string;
  price: string;
  /** On the picture, or below the name when there is none. */
  note?: ReactNode;
  /** At the end of the price line, while nothing is chosen. */
  trailing?: ReactNode;
  /** On the bill: a tick, and room for the quantity at the end of the price line. */
  chosen?: boolean;
  /** Only a number is there, not the buttons to change it. */
  narrow?: boolean;
}

/** Picture, category and name of an item, and below a dashed line its price. Goes into a bordered column. */
export function TileFace({ picture, monogram, category, name, price, note, trailing, chosen, narrow }: TileFaceProps) {
  const tint = monogram?.colorVar;
  const hasBox = Boolean(picture || monogram);
  return (
    <>
      {hasBox && (
        <span
          className={cn('relative mx-2 mt-2 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-md', picture ? 'bg-page' : 'bg-primary-subtle text-primary')}
          {...(!picture && tint && { style: { backgroundColor: `color-mix(in srgb, var(${tint}) 14%, var(--color-surface))`, color: `var(${tint})` } })}
        >
          {picture ?? <span aria-hidden className="text-2xl font-bold tracking-wide select-none">{monogram?.letters}</span>}
        </span>
      )}
      <span className={cn('flex w-full flex-1 flex-col px-2.5 pb-2', hasBox ? 'pt-2' : 'pt-3')}>
        <span className="line-clamp-2 text-sm leading-snug font-semibold break-words">{name}</span>
        {!hasBox && note && <span className="flex pt-1 pb-0.5">{note}</span>}
        {/* Read after the name, seen above it. */}
        {category && <span className="order-first truncate text-xs text-muted">{category}</span>}
        <span className={cn('mt-auto flex min-h-10 items-end justify-between gap-1', chosen && (narrow ? 'pe-7' : 'pe-19'))}>
          <span className={cn('min-w-0 truncate leading-7 font-bold tabular-nums', (chosen && !narrow ? price.length > 7 : price.length > 13) && 'text-xs leading-7')}>{price}</span>
          {!chosen && trailing}
        </span>
      </span>
      {hasBox && note && <span className="pointer-events-none absolute start-3 top-3 flex">{note}</span>}
      {chosen && <span aria-hidden className="absolute end-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-success text-surface"><Check className="size-3" strokeWidth={3} /></span>}
      {/* Between the name and the price. */}
      <span aria-hidden className="pointer-events-none absolute inset-x-2.5 bottom-11 border-t border-dashed border-line" />
    </>
  );
}
