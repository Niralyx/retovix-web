/** The part of the setup that the pages use. */
export interface OnboardingState {
  tenantId: string;
  tenantName: string;
  /** The first open step, from 1. */
  currentStep: number;
  completedSteps: number[];
  completed: boolean;
}
