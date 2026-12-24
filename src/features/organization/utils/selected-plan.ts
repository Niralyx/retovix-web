import { PLAN_CODES, type BillingCycle, type PlanCode } from '../data/options';

const asPlan = (value: unknown) => PLAN_CODES.find((code) => code === value);
const asBilling = (value: unknown): BillingCycle | undefined => (value === 'monthly' || value === 'yearly' ? value : undefined);

/** From the address, else what was chosen before, else the popular plan. */
export function selectedPlan(params: URLSearchParams, before?: { plan?: string; billing?: string }): { plan: PlanCode; billing: BillingCycle } {
  return {
    plan: asPlan(params.get('plan')) ?? asPlan(before?.plan) ?? 'professional',
    billing: asBilling(params.get('billing')) ?? asBilling(before?.billing) ?? 'yearly',
  };
}
