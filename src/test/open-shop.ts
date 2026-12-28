import { vi } from 'vitest';
import type { Permission } from '@/config/permissions';
import { organizationService } from '@/features/organization/services/organization.service';
import type { Organization } from '@/features/organization/types/organization.types';
import { session } from '@/services/session';

export const OWNER: Permission[] = ['business.manage', 'staff.manage', 'item.view', 'item.manage', 'cost.view', 'stock.view', 'stock.manage', 'register.manage', 'pos.use', 'sale.discount', 'sale.view', 'sale.return', 'sale.cancel', 'customer.view', 'customer.add', 'customer.manage', 'report.view'];
export const CASHIER: Permission[] = ['item.view', 'stock.view', 'pos.use', 'sale.view', 'customer.view', 'customer.add'];

/** Opens Siva Mart for a person with these permissions. */
export function openShop(permissions = OWNER, changes: Partial<Organization> = {}) {
  session.setBusiness({ id: 't1', slug: 'siva-mart' });
  const shop = {
    id: 'm1', tenantId: 't1', slug: 'siva-mart', name: 'Siva Mart', status: 'active', role: permissions === OWNER ? 'Owner' : 'Cashier', permissions, allBranches: true, currency: 'INR', onboardingCompleted: true,
    subscription: { planName: 'Premium', status: 'trialing', trialDaysLeft: 9, maxStores: null, maxPeople: null, features: ['reports', 'imports', 'roles'] }, ...changes,
  } as Organization;
  vi.spyOn(organizationService, 'list').mockResolvedValue([shop]);
}
