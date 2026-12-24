import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

const STEPS = ['Configure', 'Map Fields', 'Preview'];

export const ImportSteps = ({ current }: { current: number }) => (
  <ol aria-label="Import steps" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm">
    {STEPS.map((name, i) => {
      const done = i < current;
      const active = i === current;
      return (
        <li key={name} aria-current={active ? 'step' : undefined} className="flex items-center gap-2">
          {i > 0 && <span aria-hidden className="me-1 hidden h-px w-8 bg-line sm:block" />}
          <span className={cn('grid size-6 place-items-center rounded-full border text-xs', done ? 'border-success bg-success text-on-primary' : active ? 'border-primary bg-primary text-on-primary' : 'border-control-line text-muted')}>
            {done ? <Check aria-hidden className="size-3.5" strokeWidth={3} /> : i + 1}
          </span>
          <span className={cn(done || active ? 'font-medium' : 'text-muted', !active && 'max-sm:sr-only')}>{name}{done && <span className="sr-only"> (completed)</span>}</span>
        </li>
      );
    })}
  </ol>
);
