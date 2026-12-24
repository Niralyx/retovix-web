import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import { CHECKLIST } from '../data/checklist';

export const StepMark = ({ step, done, current = false }: { step: number; done: boolean; current?: boolean }) => (
  <span
    className={cn(
      'grid size-5 shrink-0 place-items-center rounded-full border text-xs',
      done ? 'border-primary bg-primary text-on-primary' : current ? 'border-dashed border-primary text-primary' : 'border-control-line text-muted',
    )}
  >
    {done ? <Check aria-hidden className="size-3" strokeWidth={3} /> : step}
  </span>
);

export const StepProgress = ({ done, className }: { done: number; className?: string }) => (
  <div aria-hidden className={cn('flex gap-0.5', className)}>
    {CHECKLIST.map(({ step }, i) => <span key={step} className={cn('h-1.5 flex-1 first:rounded-s-full last:rounded-e-full', i < done ? 'bg-primary' : 'bg-primary/20')} />)}
  </div>
);
