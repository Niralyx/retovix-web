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
import type { OnboardingState } from '../types/onboarding.types';

function mergeCompleted(existing: number[], step: number) {
  return existing.includes(step) ? existing : [...existing, step].sort((a, b) => a - b);
}

export function OnboardingWizardPage() {
  const navigate = useNavigate();
  const wizard = useOnboardingWizard();
  const saveOnboarding = useSaveOnboarding();
  const sendInvites = useSendStaffInvites();
  const [stepOverride, setStepOverride] = useState<number | null>(null);

  const persist = async (patch: Partial<OnboardingState>, completedStep: number, nextStep: number, finish = false) => {
    const current = wizard.data;
    if (!current) return;
    const completedSteps = mergeCompleted(current.completedSteps, completedStep);
    try {
      await saveOnboarding.mutateAsync({
        ...patch,
        completedSteps,
        currentStep: finish ? 8 : nextStep,
        completed: finish || current.completed,
      });
      if (finish) {
        toast.success('Shop onboarding complete. Your POS workspace is ready.');
        await navigate(ROUTES.home);
      } else {
        setStepOverride(nextStep);
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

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
                backTo={ROUTES.selectBusiness}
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
                    onSave={(businessDetails) => persist({ businessDetails }, 1, 2)}
                  />
                )}
                {activeStep === 2 && (
                  <StepCurrencyTax
                    initial={state.currencyTax}
                    isSaving={saveOnboarding.isPending}
                    onBack={() => setStepOverride(1)}
                    onSave={(currencyTax) => persist({ currencyTax }, 2, 3)}
                  />
                )}
                {activeStep === 3 && (
                  <StepBranchHours
                    initial={state.branch}
                    isSaving={saveOnboarding.isPending}
                    onBack={() => setStepOverride(2)}
                    onSave={(branch) => persist({ branch }, 3, 4)}
                  />
                )}
                {activeStep === 4 && (
                  <StepModules
                    initial={state.modules}
                    businessType={state.businessType}
                    isSaving={saveOnboarding.isPending}
                    onBack={() => setStepOverride(3)}
                    onSave={(modules) => persist({ modules }, 4, 5)}
                  />
                )}
                {activeStep === 5 && (
                  <StepProducts
                    initial={state.catalog}
                    currency={currency}
                    isSaving={saveOnboarding.isPending}
                    onBack={() => setStepOverride(4)}
                    onSave={(catalog) => persist({ catalog }, 5, 6)}
                  />
                )}
                {activeStep === 6 && (
                  <StepOpeningStock
                    initial={state.openingStock}
                    currency={currency}
                    isSaving={saveOnboarding.isPending}
                    onBack={() => setStepOverride(5)}
                    onSkip={() => void persist({ openingStock: { ...state.openingStock, skipped: true } }, 6, 7)}
                    onSave={(openingStock) => persist({ openingStock }, 6, 7)}
                  />
                )}
                {activeStep === 7 && (
                  <StepEmailSender
                    initial={state.emailSender}
                    isSaving={saveOnboarding.isPending}
                    onBack={() => setStepOverride(6)}
                    onSkip={() => void persist({ emailSender: { ...state.emailSender, skipped: true } }, 7, 8)}
                    onSave={(emailSender) => persist({ emailSender }, 7, 8)}
                  />
                )}
                {activeStep === 8 && (
                  <StepInviteStaff
                    initial={state.staffInvites}
                    defaultBranch={state.branch.branchName}
                    isSaving={saveOnboarding.isPending || sendInvites.isPending}
                    onBack={() => setStepOverride(7)}
                    onSkip={() => void persist({ staffInvites: { ...state.staffInvites, skipped: true } }, 8, 8, true)}
                    onSave={async (staffInvites) => {
                      if (staffInvites.invites.length > 0) {
                        await sendInvites.mutateAsync(staffInvites.invites);
                      }
                      await persist({ staffInvites }, 8, 8, true);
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
