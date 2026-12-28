import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** One line of categories without a scrollbar. Fingers swipe it; a mouse gets an arrow where more is hidden. */
export function CategoryRow({ children }: { children: ReactNode }) {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ before: false, after: false });
  const look = () => {
    const { scrollLeft = 0, scrollWidth = 0, clientWidth = 0 } = row.current ?? {};
    const before = scrollLeft > 4;
    const after = scrollLeft + clientWidth < scrollWidth - 4;
    setMore((old) => (old.before === before && old.after === after ? old : { before, after }));
  };
  useEffect(() => {
    look();
    window.addEventListener('resize', look);
    return () => window.removeEventListener('resize', look);
  }, [children]);

  // The keyboard moves the row by itself, from button to button.
  const arrow = (side: 'before' | 'after') => {
    const Icon = side === 'before' ? ChevronLeft : ChevronRight;
    return more[side] && (
      <button
        type="button" aria-hidden tabIndex={-1} onClick={() => row.current?.scrollBy({ left: (side === 'before' ? -0.7 : 0.7) * row.current.clientWidth, behavior: 'smooth' })}
        className={cn('absolute inset-y-1 flex w-8 items-center justify-center rounded-full border border-line bg-surface text-muted hover:border-control-line hover:bg-subtle hover:text-foreground max-md:hidden', side === 'before' ? 'start-0' : 'end-0')}
      >
        <Icon className="size-4" />
      </button>
    );
  };
  return (
    <div className="relative -mx-1">
      <div ref={row} role="group" aria-label="Categories" onScroll={look} className="scrollbar-none flex scroll-px-12 gap-2 overflow-x-auto p-1">{children}</div>
      {arrow('before')}
      {arrow('after')}
    </div>
  );
}
