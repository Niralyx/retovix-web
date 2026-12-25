import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

const STEPS = ['Configure', 'Map Fields', 'Preview'];

export const ImportSteps = ({ current }: { current: number }) => (
  <ol aria-label="Import steps" className="mx-auto grid max-w-md grid-cols-3 text-sm">
    {STEPS.map((name, i) => {
      const done = i < current;
      const active = i === current;
      return (
        <li key={name} aria-current={active ? 'step' : undefined} className="relative flex flex-col items-center gap-1">
          {i > 0 && <span aria-hidden className={cn('absolute end-1/2 top-3.5 me-4 h-0.5 w-[calc(100%-2rem)]', i <= current ? 'bg-primary' : 'bg-line')} />}
          <span className={cn('grid size-7 place-items-center rounded-md border text-xs font-semibold', done ? 'border-primary bg-primary-subtle text-primary' : active ? 'border-primary bg-primary text-on-primary' : 'border-control-line text-muted')}>
            {done ? <Check aria-hidden className="size-4" strokeWidth={3} /> : i + 1}
          </span>
          <span className={cn('text-xs', active ? 'font-semibold' : 'text-muted')}>{name}{done && <span className="sr-only"> (completed)</span>}</span>
        </li>
      );
    })}
  </ol>
);
