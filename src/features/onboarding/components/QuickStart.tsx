import { ArrowLeft, ChevronDown, ChevronUp, X, Zap } from 'lucide-react';
import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useCurrentOrganization } from '@/features/organization/hooks/useCurrentOrganization';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { cn } from '@/lib/cn';
import { CHECKLIST } from '../data/checklist';
import { useOnboardingWizard } from '../hooks/useOnboarding';
import { useSettingUp } from '../hooks/useSettingUp';
import { StepMark, StepProgress } from './StepMarks';

const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** The setup steps in a corner of every page, for the owner of a shop that is not set up yet. */
export function QuickStart() {
  const organization = useCurrentOrganization();
  const settingUp = useSettingUp();
  const { pathname } = useLocation();
  // That page shows the steps itself.
  if (pathname === ROUTES.gettingStarted) return null;
  if (!organization || !settingUp) return null;
  return <Box key={organization.tenantId} tenantId={organization.tenantId} />;
}

function Box({ tenantId }: { tenantId: string }) {
  const id = useId();
  const [closed, setClosed] = useLocalStorage(`quick-start-closed:${tenantId}`, '');
  const [open, setOpen] = useState(false);
  const { data } = useOnboardingWizard();
  if (closed || !data || data.completed) return null;
  const next = CHECKLIST.find(({ step }) => step === data.currentStep);
  const Arrow = open ? ChevronDown : ChevronUp;
  return (
    <section
      aria-label="Quick Start Checklist"
      className="absolute end-4 bottom-20 z-(--z-sticky) flex max-h-[calc(100%-6rem)] w-88 max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-md border border-line bg-surface text-sm md:end-6"
    >
      <div className={cn('shrink-0 bg-banner bg-[url(/images/setup-pattern.svg)] px-4 py-2 md:py-3', open && 'border-b border-line')}>
        <div className="flex items-center justify-between gap-2">
          <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className={cn('flex min-h-8 items-center gap-2 font-medium', focus)}>
            <Zap aria-hidden className="size-4 text-primary" />Quick Start Checklist<Arrow aria-hidden className="size-4" />
          </button>
          <button type="button" aria-label="Close the checklist" onClick={() => setClosed('1')} className={cn('-me-2 grid size-8 place-items-center text-danger hover:bg-surface', focus)}>
            <X aria-hidden className="size-4" />
          </button>
        </div>
        {/* On a phone the closed box is one line, so that it covers little of the page. */}
        <div className={cn(!open && 'max-md:hidden')}>
          <StepProgress done={data.completedSteps.length} className="mt-1.5" />
          {next && <p className="mt-2.5 italic">Next Step: {next.label}</p>}
        </div>
      </div>
      {open && (
        <div id={id} className="flex min-h-0 flex-col">
          <ol className="min-h-0 scrollbar-slim divide-y divide-line overflow-y-auto px-4">
            {CHECKLIST.map((step) => {
              const done = data.completedSteps.includes(step.step);
              return (
                <li key={step.step}>
                  <Link to={step.to} aria-label={done ? `${step.label} (completed)` : step.label} onClick={() => setOpen(false)} className={cn('flex min-h-11 items-center gap-3 hover:text-primary', focus)}>
                    <StepMark step={step.step} done={done} />{step.label}
                  </Link>
                </li>
              );
            })}
          </ol>
          <Link to={ROUTES.gettingStarted} className={cn('flex min-h-11 shrink-0 items-center gap-3 bg-page px-4 italic hover:text-primary', focus)}>
            <ArrowLeft aria-hidden className="size-4" />Back to Getting Started
          </Link>
        </div>
      )}
    </section>
  );
}
