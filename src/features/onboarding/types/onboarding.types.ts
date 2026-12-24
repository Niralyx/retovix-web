import type { Address } from '@/components/ui/fields';

export type TenantStatus =
  | 'pending_approval'
  | 'provisioning'
  | 'provisioning_failed'
  | 'active'
  | 'suspended'
  | 'archived';

export interface TenantMembership {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  businessType: string;
  businessTypeLabel: string;
  status: TenantStatus;
  role: string;
  branchesCount: number;
  currency: string;
  onboardingCompleted: boolean;
  onboardingStep: number;
}

export interface PendingInvitation {
  id: string;
  token: string;
  tenantName: string;
  branchName: string;
  role: string;
  invitedBy: string;
  expiresAt: string;
}

export interface TenantsOverview {
  tenants: TenantMembership[];
  pendingInvitations: PendingInvitation[];
}

export interface BusinessDetailsData {
  displayName: string;
  legalName: string;
  taxNumber: string;
  phone: string;
  email: string;
  address: Address;
}

export interface CurrencyTaxData {
  currency: string | null;
  timezone: string | null;
  taxEnabled: boolean;
  taxName: string;
  taxRatePercent: number | null;
  taxInclusive: boolean;
  currencyLocked: boolean;
}

export interface BranchHoursData {
  branchName: string;
  branchCode: string;
  branchPhone: string;
  openTime: string;
  closeTime: string;
  workingDays: string[];
}

export interface OnboardingModuleItem {
  code: string;
  name: string;
  description: string;
  release: 'MVP' | 'R2' | 'R3';
  suggested: boolean;
  enabled: boolean;
}

export interface StarterProductItem {
  name: string;
  sku: string;
  category: string | null;
  unit: string | null;
  price: number | null;
  taxRate: number | null;
}

export interface CatalogSetupData {
  categories: string[];
  starterProducts: StarterProductItem[];
}

export interface OpeningStockRow {
  sku: string;
  name: string;
  quantity: number | null;
  unitCost: number | null;
}

export interface OpeningStockData {
  skipped?: boolean;
  items: OpeningStockRow[];
}

export interface EmailSenderData {
  mode: 'platform' | 'custom';
  host: string;
  port: number | null;
  secure: boolean;
  username: string;
  fromName: string;
  fromEmail: string;
  testSent?: boolean;
  skipped?: boolean;
}

export interface StaffInviteRow {
  email: string;
  role: string | null;
  branchName: string;
}

export interface StaffInvitesData {
  skipped?: boolean;
  invites: StaffInviteRow[];
}

export interface OnboardingState {
  tenantId: string;
  tenantName: string;
  businessType: string;
  currentStep: number;
  completedSteps: number[];
  completed: boolean;
  businessDetails: BusinessDetailsData;
  currencyTax: CurrencyTaxData;
  branch: BranchHoursData;
  modules: OnboardingModuleItem[];
  catalog: CatalogSetupData;
  openingStock: OpeningStockData;
  emailSender: EmailSenderData;
  staffInvites: StaffInvitesData;
}
