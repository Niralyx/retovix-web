import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface TileFaceProps {
  /** Fills its box. */
  picture?: ReactNode;
  name: string;
  price: string;
  note?: ReactNode;
  className?: string | undefined;
}

/** Picture, name and price of an item, as on the Sell page. Goes into a bordered column. */
export const TileFace = ({ picture, name, price, note, className }: TileFaceProps) => (
  <>
    {picture && <span className="block aspect-[4/3] w-full border-b border-line bg-surface">{picture}</span>}
    <span className={cn('flex min-h-28 w-full flex-1 flex-col gap-1 p-3', className)}>
      <span className={cn('font-medium break-words', picture ? 'line-clamp-2 text-sm' : 'line-clamp-3 text-base leading-snug')}>{name}</span>
      <span className="mt-auto pt-1 text-lg leading-tight font-semibold tabular-nums">{price}</span>
      {note}
    </span>
  </>
);
