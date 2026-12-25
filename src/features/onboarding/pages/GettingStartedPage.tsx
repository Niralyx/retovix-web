import { ArrowRight, CircleDollarSign, Clock, Lightbulb, Mail, Tags, UserRound, UserRoundPlus, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AsyncView } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { PageSkeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { appConfig } from '@/config/app.config';
import { env } from '@/config/env';
import { ROUTES } from '@/config/routes';
import { support } from '@/config/support';
import { useAuth } from '@/features/auth';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { StepMark, StepProgress } from '../components/StepMarks';
import { CHECKLIST, type ChecklistStep } from '../data/checklist';
import { useOnboardingWizard, useSaveOnboarding } from '../hooks/useOnboarding';
import { onboardingService } from '../services/onboarding.service';
import type { OnboardingState } from '../types/onboarding.types';

const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';
const textLink = cn('text-primary underline underline-offset-2 hover:text-primary-hover', focus);

/** The first page of a new shop: what is done, what is next, and where to get help. */
export function GettingStartedPage() {
  const wizard = useOnboardingWizard();
  return (
    <div className="flex min-h-full flex-col">
      <title>{`Getting Started · ${appConfig.name}`}</title>
      <AsyncView
        data={wizard.data}
        isLoading={wizard.isLoading}
        error={wizard.error}
        onRetry={() => void wizard.refetch()}
        loader={<div className="p-6"><PageSkeleton /></div>}
      >
        {(state) => <Checklist state={state} />}
      </AsyncView>
      <MoreAndHelp />
    </div>
  );
}

function Checklist({ state }: { state: OnboardingState }) {
  const { user } = useAuth();
  const [chosen, setChosen] = useState<number | null>(null);
  const current = chosen ?? state.currentStep;
  const step = CHECKLIST.find((s) => s.step === current) ?? (CHECKLIST[0] as ChecklistStep);
  const done = state.completedSteps.length;

  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-4 bg-banner bg-[url(/images/setup-pattern.svg)] px-4 py-5 md:px-6">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold break-words">Welcome, {user?.name}!</h1>
          <p className="mt-1 text-sm text-muted">Follow our quick checklist to get started with Retovix POS</p>
        </div>
        <div className="rounded-md bg-banner px-1 md:me-8">
          <p className="text-sm text-muted">{done}/{CHECKLIST.length} Steps Completed</p>
          <StepProgress done={done} className="mt-2 w-44" />
        </div>
      </section>

      <section className="grid flex-1 bg-surface lg:grid-cols-[19rem_1fr]">
        <nav aria-label="Setup steps" className="border-line p-3 lg:border-e">
          <ol className="flex flex-col gap-1">
            {CHECKLIST.map((s) => {
              const isDone = state.completedSteps.includes(s.step);
              const isCurrent = s.step === step.step;
              return (
                <li key={s.step}>
                  <button
                    type="button"
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-label={isDone ? `${s.label} (completed)` : s.label}
                    onClick={() => setChosen(s.step)}
                    className={cn('flex min-h-10 w-full items-center gap-3 px-3 text-start text-sm', focus, isCurrent ? 'bg-banner font-medium' : 'hover:bg-subtle')}
                  >
                    <StepMark step={s.step} done={isDone} current={isCurrent} />
                    {s.label}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
        <StepPanel key={step.step} step={step} done={state.completedSteps.includes(step.step)} onChoose={setChosen} />
      </section>
    </>
  );
}

const secondary = 'border-primary text-primary';

const Choice = ({ text, children }: { text: string; children: ReactNode }) => (
  <div className="flex flex-1 flex-col items-start justify-between gap-5">
    <p className="text-sm leading-relaxed">{text}</p>
    {children}
  </div>
);

const Or = () => (
  <div aria-hidden className="flex items-center gap-1 text-sm text-muted md:flex-col">
    <span className="h-px flex-1 bg-line md:h-auto md:w-px" />
    <span className="grid size-8 place-items-center rounded-full border border-line">Or</span>
    <span className="h-px flex-1 bg-line md:h-auto md:w-px" />
  </div>
);

function StepPanel({ step, done, onChoose }: { step: ChecklistStep; done: boolean; onChoose: (step: number | null) => void }) {
  const navigate = useNavigate();
  const save = useSaveOnboarding();
  const skip = () =>
    save.mutate(() => onboardingService.skipStep(step.step), {
      // Goes on to the next open step.
      onSuccess: () => onChoose(null),
      onError: (error) => void toast.error(getErrorMessage(error)),
    });

  return (
    <div className="relative flex flex-col gap-6 px-4 py-6 md:px-10 md:py-8 lg:pb-36">
      <h2 className="text-base font-semibold">{step.title}</h2>
      <div className="flex max-w-4xl flex-col gap-6 rounded-md border border-line p-5 md:flex-row md:p-8">
        {step.bulk && (
          <>
            <Choice text={step.bulk.text}><Button onClick={() => void navigate(step.bulk?.to ?? '')}>{step.bulk.action}</Button></Choice>
            <Or />
          </>
        )}
        <Choice text={step.text}>
          <Button {...(step.bulk && { variant: 'outline', className: secondary })} onClick={() => void navigate(step.to)}>{step.action}</Button>
        </Choice>
        {step.other === 'skip' && !done && (
          <>
            <Or />
            <Choice text="Not needed today? Skip this step and come back to it at any time.">
              <Button variant="outline" className={secondary} isLoading={save.isPending} onClick={skip}>Skip for now</Button>
            </Choice>
          </>
        )}
      </div>
      {step.tip && (
        <div className="flex max-w-4xl items-start gap-2.5 rounded-md bg-banner px-4 py-3 text-sm italic">
          <Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0" />
          <p>
            {step.tip.text}<br />
            {step.tip.to
              ? <Link to={step.tip.to} className={cn(textLink, 'italic')}>{step.tip.link}</Link>
              : <button type="button" onClick={() => onChoose(step.tip?.step ?? null)} className={cn(textLink, 'italic')}>{step.tip.link}</button>}
          </p>
        </div>
      )}
      <img src={step.picture ?? '/images/setup-boxes.svg'} alt="" className="pointer-events-none absolute end-4 bottom-0 hidden w-60 lg:block" />
    </div>
  );
}

function MoreAndHelp() {
  return (
    <section className="grid gap-8 border-t border-line bg-page px-4 py-8 md:grid-cols-3 md:px-8">
      <Column title="More with Retovix POS">
        <Row icon={UserRound}><Link to={ROUTES.customers} className={cn('hover:text-primary', focus)}>Customers</Link></Row>
        <Row icon={Clock}><Link to={ROUTES.sessions} className={cn('hover:text-primary', focus)}>Manage Sessions</Link></Row>
        <Row icon={CircleDollarSign}><Link to={ROUTES.salesReport} className={cn('hover:text-primary', focus)}>Sales Report</Link></Row>
        <Row icon={UserRoundPlus}><Link to={ROUTES.inviteUsers} className={cn('hover:text-primary', focus)}>Invite Users</Link></Row>
      </Column>
      <Column title="Need Help?">
        <Row icon={Mail}>Email us at <a href={`mailto:${support.email}`} className={cn('underline decoration-dashed underline-offset-4 hover:text-primary', focus)}>{support.email}</a></Row>
        <Row icon={Tags}><a href={`${env.siteUrl}/pricing`} target="_blank" rel="noopener noreferrer" className={cn('hover:text-primary', focus)}>Plans and pricing</a></Row>
      </Column>
      <div>
        <h2 className="text-sm font-semibold">Need experts help to jumpstart your business?</h2>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted">Our team helps you set up Retovix POS, from your items and taxes to training your staff.</p>
        <a href={`mailto:${support.email}?subject=${encodeURIComponent('Help with my shop setup')}`} className={cn(textLink, 'mt-3 inline-flex items-center gap-1.5 text-sm')}>
          Get in touch <ArrowRight aria-hidden className="size-3.5" />
        </a>
      </div>
    </section>
  );
}

const Column = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <h2 className="text-sm font-semibold">{title}</h2>
    <ul className="mt-3 flex flex-col gap-3 text-sm text-muted">{children}</ul>
  </div>
);
const Row = ({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) => (
  <li className="flex items-center gap-2.5"><Icon aria-hidden className="size-4 shrink-0" /><span className="min-w-0 break-words">{children}</span></li>
);
