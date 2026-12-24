import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageContainer, PageHeader } from '@/components/layout/page';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { FormSkeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import { getErrorMessage } from '@/services/api-error';
import { OnboardingStepper } from '../components/OnboardingStepper';
import { StepBranchHours } from '../components/steps/StepBranchHours';
import { StepBusinessDetails } from '../components/steps/StepBusinessDetails';
import { StepCurrencyTax } from '../components/steps/StepCurrencyTax';
import { StepEmailSender } from '../components/steps/StepEmailSender';
import { StepInviteStaff } from '../components/steps/StepInviteStaff';
import { StepModules } from '../components/steps/StepModules';
import { StepOpeningStock } from '../components/steps/StepOpeningStock';
import { StepProducts } from '../components/steps/StepProducts';
import { useOnboardingWizard, useSaveOnboarding, useSendStaffInvites } from '../hooks/useOnboarding';
import type { OnboardingStep } from '../types/onboarding.types';

export function OnboardingWizardPage() {
  const navigate = useNavigate();
  const wizard = useOnboardingWizard();
  const saveOnboarding = useSaveOnboarding();
  const sendInvites = useSendStaffInvites();
  const [stepOverride, setStepOverride] = useState<number | null>(null);

  /** Errors go back to the form, which shows them below the fields. */
  const save = async (input: OnboardingStep | { skip: number }) => {
    const step = 'skip' in input ? input.skip : input.step;
    const next = await saveOnboarding.mutateAsync(input);
    if (step < 8) return setStepOverride(step + 1);
    if (next.completed) {
      toast.success('Shop setup complete.');
      await navigate(ROUTES.home);
    } else {
      toast.info(`Saved. Step ${next.currentStep} is still open.`);
      setStepOverride(next.currentStep);
    }
  };
  /** For buttons outside a form. */
  const saveOrToast = (input: OnboardingStep | { skip: number }) => save(input).catch((error: unknown) => void toast.error(getErrorMessage(error)));

  return (
    <PageContainer>
      <AsyncView
        data={wizard.data}
        isLoading={wizard.isLoading}
        error={wizard.error}
        onRetry={() => void wizard.refetch()}
        loader={<FormSkeleton fields={5} />}
      >
        {(state) => {
          const activeStep = stepOverride ?? state.currentStep ?? 1;
          const currency = state.currencyTax.currency || 'INR';

          return (
            <div className="flex flex-col gap-6">
              <PageHeader
                title={`${state.tenantName} setup`}
                description="Complete the 8-step workspace setup. Progress saves automatically at each step."
                backTo={ROUTES.organizations}
                badge={state.completed ? <Badge variant="success">Completed</Badge> : <Badge variant="info">In progress</Badge>}
              />

              <OnboardingStepper
                currentStep={activeStep}
                completedSteps={state.completedSteps}
                onStepSelect={(step) => setStepOverride(step)}
              />

              <section aria-label={`Step ${activeStep}`} className="rounded-md border border-line bg-surface p-5 sm:p-6">
                {activeStep === 1 && (
                  <StepBusinessDetails
                    initial={state.businessDetails}
                    isSaving={saveOnboarding.isPending}
                    onSave={(values) => save({ step: 1, values })}
                  />
                )}
                {activeStep === 2 && (
                  <StepCurrencyTax
                    initial={state.currencyTax}
                    isSaving={saveOnboarding.isPending}
                    onBack={() => setStepOverride(1)}
                    onSave={(values) => save({ step: 2, values })}
                  />
                )}
                {activeStep === 3 && (
                  <StepBranchHours
                    initial={state.branch}
                    isSaving={saveOnboarding.isPending}
                    onBack={() => setStepOverride(2)}
                    onSave={(values) => save({ step: 3, values })}
                  />
                )}
                {activeStep === 4 && (
                  <StepModules
                    initial={state.modules}
                    businessType={state.businessType}
                    isSaving={saveOnboarding.isPending}
                    onBack={() => setStepOverride(3)}
                    onSave={(values) => saveOrToast({ step: 4, values })}
                  />
                )}
                {activeStep === 5 && (
                  <StepProducts
                    initial={state.catalog}
                    currency={currency}
                    isSaving={saveOnboarding.isPending}
                    onBack={() => setStepOverride(4)}
                    onSave={(values) => save({ step: 5, values })}
                  />
                )}
                {activeStep === 6 && (
                  <StepOpeningStock
                    initial={state.openingStock}
                    currency={currency}
                    isSaving={saveOnboarding.isPending}
                    onBack={() => setStepOverride(5)}
                    onSkip={() => void saveOrToast({ skip: 6 })}
                    onSave={(values) => save({ step: 6, values })}
                  />
                )}
                {activeStep === 7 && (
                  <StepEmailSender
                    initial={state.emailSender}
                    isSaving={saveOnboarding.isPending}
                    onBack={() => setStepOverride(6)}
                    onSkip={() => void saveOrToast({ skip: 7 })}
                    onSave={(values) => save({ step: 7, values })}
                  />
                )}
                {activeStep === 8 && (
                  <StepInviteStaff
                    initial={state.staffInvites}
                    defaultBranch={state.branch.branchName}
                    isSaving={saveOnboarding.isPending || sendInvites.isPending}
                    onBack={() => setStepOverride(7)}
                    onSkip={() => void saveOrToast({ skip: 8 })}
                    onSave={async (values) => {
                      if (values.invites.length > 0) await sendInvites.mutateAsync(values.invites);
                      await save({ step: 8, values });
                    }}
                  />
                )}
              </section>
            </div>
          );
        }}
      </AsyncView>
    </PageContainer>
  );
}
