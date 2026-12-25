import { ArrowLeft, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button, IconButton } from '@/components/ui/button';
import { cn } from '@/lib/cn';

/** Covers the whole row, so that a click anywhere opens it. The row needs `relative`; other buttons and links in it need `relative` too. */
export const rowLink = 'rounded-md font-medium hover:underline after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** A list, and beside it the details of one row. Phones show one of the two. Columns inside can follow the width with `@2xl:` and `@4xl:`. */
export function SplitView({ children, details }: { children: ReactNode; details: ReactNode }) {
  return (
    <div className="flex min-h-full bg-surface lg:h-full">
      <div className={cn('@container min-w-0 flex-1 flex-col lg:flex lg:scrollbar-slim lg:overflow-y-auto', details ? 'hidden' : 'flex')}>{children}</div>
      {details}
    </div>
  );
}

interface DetailsPaneProps {
  /** What it shows, in lower case: "bill". */
  noun: string;
  /** Name of the list, for the way back on phones. */
  list: string;
  onClose: () => void;
  actions?: ReactNode;
  /** For receipts: the darker counter below the paper. */
  counter?: boolean;
  children: ReactNode;
}

export function DetailsPane({ noun, list, onClose, actions, counter, children }: DetailsPaneProps) {
  return (
    <section aria-label={`Details of the ${noun}`} className={cn('@container flex w-full min-w-0 flex-col border-line lg:scrollbar-slim lg:w-96 lg:shrink-0 lg:overflow-y-auto lg:border-s xl:w-md', counter ? 'bg-counter' : 'bg-surface')}>
      <div className="flex items-start gap-2 px-4 pt-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 lg:ps-2">
          <Button variant="ghost" size="sm" leftIcon={ArrowLeft} className="-ms-3 me-auto lg:hidden" onClick={onClose}>{list}</Button>
          {actions}
        </div>
        <IconButton icon={X} size="sm" label={`Close the ${noun}`} className="max-lg:hidden" onClick={onClose} />
      </div>
      {children}
    </section>
  );
}

/** Names and values below each other. Leaves out what is empty. */
export function Facts({ facts }: { facts: [string, ReactNode][] }) {
  const shown = facts.filter(([, value]) => value || value === 0);
  if (!shown.length) return null;
  return (
    <dl className="divide-y divide-dashed divide-line border-y border-dashed border-line text-sm">
      {shown.map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-2"><dt className="shrink-0 text-muted">{label}</dt><dd className="min-w-0 text-end font-medium break-words tabular-nums">{value}</dd></div>)}
    </dl>
  );
}
