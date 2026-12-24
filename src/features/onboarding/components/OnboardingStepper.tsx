import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/loader';
import { cn } from '@/lib/cn';

export interface WizardStepMeta {
  number: number;
  title: string;
  shortTitle: string;
  optional?: boolean;
}

export const ONBOARDING_STEPS: WizardStepMeta[] = [
  { number: 1, title: 'Business details', shortTitle: 'Business' },
  { number: 2, title: 'Currency & tax', shortTitle: 'Tax' },
  { number: 3, title: 'First branch & hours', shortTitle: 'Branch' },
  { number: 4, title: 'Branch modules', shortTitle: 'Modules' },
  { number: 5, title: 'Categories & products', shortTitle: 'Products' },
  { number: 6, title: 'Opening stock', shortTitle: 'Stock', optional: true },
  { number: 7, title: 'Email sender', shortTitle: 'SMTP', optional: true },
  { number: 8, title: 'Invite staff', shortTitle: 'Team', optional: true },
];

interface OnboardingStepperProps {
  currentStep: number;
  completedSteps: number[];
  onStepSelect: (step: number) => void;
}

export function OnboardingStepper({ currentStep, completedSteps, onStepSelect }: OnboardingStepperProps) {
  const pct = Math.round((completedSteps.length / ONBOARDING_STEPS.length) * 100);

  return (
    <section aria-label="Onboarding progress" className="rounded-md border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            Step {currentStep} of {ONBOARDING_STEPS.length}
          </p>
          <p className="text-sm font-semibold text-foreground">
            {ONBOARDING_STEPS.find((s) => s.number === currentStep)?.title}
          </p>
        </div>
        <span className="text-xs font-medium text-muted">
          {completedSteps.length} of {ONBOARDING_STEPS.length} completed
        </span>
      </div>

      <div className="mt-3">
        <Progress label="Setup completion" value={pct} variant="primary" />
      </div>

      <nav aria-label="Onboarding steps" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
        {ONBOARDING_STEPS.map((step) => {
          const isCurrent = step.number === currentStep;
          const isDone = completedSteps.includes(step.number);
          const reachable = isDone || isCurrent || step.number <= Math.max(1, ...completedSteps, currentStep);
          return (
            <Button
              key={step.number}
              type="button"
              variant="outline"
              size="sm"
              disabled={!reachable}
              onClick={() => onStepSelect(step.number)}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                'h-auto justify-start gap-2 px-2.5 py-2 text-left text-xs font-normal',
                isCurrent && 'border-primary bg-primary-subtle font-semibold text-foreground hover:bg-primary-subtle',
                !isCurrent && isDone && 'border-line bg-surface font-medium text-foreground hover:border-control-line hover:bg-subtle',
                !isCurrent && !isDone && reachable && 'border-line bg-subtle/60 text-muted hover:text-foreground',
              )}
            >
              <span
                className={cn(
                  'inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold',
                  isDone && 'bg-success text-on-primary',
                  !isDone && isCurrent && 'bg-primary text-on-primary',
                  !isDone && !isCurrent && 'bg-line text-muted',
                )}
              >
                {isDone ? <Check aria-hidden className="size-3" /> : step.number}
              </span>
              <span className="truncate">{step.shortTitle}</span>
            </Button>
          );
        })}
      </nav>
    </section>
  );
}
