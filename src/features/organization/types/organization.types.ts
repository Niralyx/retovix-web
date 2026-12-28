import type { Permission } from '@/config/permissions';
import type { BillingCycle, PlanCode } from '../data/options';

export interface SignupInput {
  name: string;
  email: string;
  password: string;
  industry: string;
  phone: string;
  state: string;
  terms: boolean;
  plan: PlanCode;
  billing: BillingCycle;
}

export interface Verification {
  verificationId: string;
  email: string;
  codeExpiresInSeconds: number;
  resendAfterSeconds: number;
}

export interface BusinessSetupInput {
  vertical: 'retail' | 'restaurant';
  businessName: string;
  phone: string;
  businessType: string;
  country: string;
  state: string;
  gstin?: string;
  street: string;
  city: string;
  postalCode: string;
  timezone: string;
  currency: string;
  fiscalYearStartMonth: number;
  inventoryStartDate: string;
  plan: PlanCode;
  billing: BillingCycle;
}

export type OrganizationStatus = 'provisioning' | 'provisioning_failed' | 'active' | 'suspended' | 'archived';

export interface Provisioning {
  tenantId: string;
  status: OrganizationStatus;
  steps: { code: string; label: string; state: 'waiting' | 'running' | 'done' | 'failed' }[];
  dashboardUrl: string | null;
}

/** Parts of the app that not every plan has. */
export type PlanFeature = 'reports' | 'imports' | 'roles' | 'support';

/** Null: no limit. */
export interface PlanLimits {
  maxStores: number | null;
  /** With the owner and open invitations. */
  maxPeople: number | null;
  features: PlanFeature[];
}

export interface Subscription extends PlanLimits {
  plan: PlanCode;
  planName: string;
  billing: BillingCycle;
  status: 'active' | 'trialing' | 'trial_ended';
  trialEndsAt: string | null;
  trialDaysLeft: number;
  /** The free trial was used up: paid plans are arranged with our team from then on. */
  trialUsed: boolean;
  /** The plan that the owner asked our team for. */
  request: { plan: PlanCode; planName: string; billing: BillingCycle; at: string } | null;
  locations: number;
  currency: string;
  perMonthMinor: number;
  perPeriodMinor: number;
}

export interface ReceiptSettings {
  /** Width of the paper in millimetres. */
  paper: 58 | 80;
  /** Below the bill. Empty: nothing. */
  lastLine: string;
}
export interface Organization {
  id: string;
  tenantId: string;
  orgId: string;
  slug: string;
  name: string;
  status: OrganizationStatus;
  role: string;
  /** What the signed-in person may do there. */
  permissions: Permission[];
  /** They may use every store. */
  allBranches: boolean;
  currency: string;
  /** How the shop prints. */
  receipt: ReceiptSettings;
  isDefault: boolean;
  onboardingCompleted: boolean;
  country: string;
  state: string;
  createdAt: string;
  subscription: Subscription;
  dashboardUrl: string | null;
}

export interface BusinessProfile {
  tenantId: string;
  orgId: string;
  vertical: 'retail' | 'restaurant';
  businessType: string;
  businessName: string;
  phone: string;
  email: string;
  website: string;
  /** The picture itself, as a data URL. */
  logo: string | null;
  country: string;
  state: string;
  gstin: string;
  street: string;
  line2: string;
  city: string;
  postalCode: string;
  language: string;
  dateFormat: string;
  timezone: string;
  currency: string;
  fiscalYearStartMonth: number;
}

/** What the form changes. The GSTIN is in the GST settings, currency and time zone in a dialog. */
export type BusinessProfileInput = Omit<BusinessProfile, 'tenantId' | 'orgId' | 'vertical' | 'email' | 'logo' | 'country' | 'gstin' | 'timezone' | 'currency'>;
export type RegionalInput = Pick<BusinessProfile, 'timezone' | 'currency'>;

export interface Plan extends PlanLimits {
  code: PlanCode;
  name: string;
  currency: string;
  monthlyMinor: number;
  yearlyMinor: number;
  trialDays: number;
}
