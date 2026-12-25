import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { CardSkeleton } from '@/components/ui/skeleton';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { CHECKLIST } from '../data/checklist';
import { useOnboardingWizard } from '../hooks/useOnboarding';
import { StepMark, StepProgress } from './StepMarks';

const focus = 'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus';

/** What is left of the setup, until every step is done or skipped. */
export function SetupSteps() {
  const wizard = useOnboardingWizard();
  if (wizard.data?.completed) return null;
  return (
    <section aria-labelledby="setup">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="setup" className="text-lg font-semibold">Set up your shop</h2>
        <Link to={ROUTES.gettingStarted} className="rounded-md text-sm text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-focus">All steps with help</Link>
      </div>
      <AsyncView data={wizard.data} isLoading={wizard.isLoading} error={wizard.error && getErrorMessage(wizard.error)} onRetry={() => void wizard.refetch()} loader={<CardSkeleton />}>
        {({ completedSteps, currentStep }) => {
          const left = CHECKLIST.filter(({ step }) => !completedSteps.includes(step));
          return (
            <div className="mt-3 overflow-hidden rounded-md border border-line bg-surface">
              <div className="flex items-center gap-4 px-4 py-3 text-sm"><p className="shrink-0 font-medium">{completedSteps.length} of {CHECKLIST.length} done</p><StepProgress done={completedSteps.length} className="flex-1" /></div>
              <ol className="divide-y divide-line border-t border-line">
                {left.map(({ step, label, to, action }) => {
                  const next = step === currentStep;
                  return (
                    <li key={step}>
                      <Link to={to} className={cn('flex min-h-12 items-center gap-3 px-4 text-sm hover:bg-subtle', focus)}>
                        <StepMark step={step} done={false} current={next} /><span className={cn('min-w-0 flex-1', next && 'font-semibold')}>{label}</span>
                        {next && <span className="hidden text-muted sm:inline">{action}</span>}<ArrowRight aria-hidden className="size-4 shrink-0 text-muted" />
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        }}
      </AsyncView>
    </section>
  );
}
