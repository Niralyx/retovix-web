import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, matchRoutes, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { appRoutes, posRoutes } from '@/app/router/app.routes';
import { AuthContext, type Auth } from '@/features/auth/hooks/auth-context';
import { ALL_PAGES } from '@/config/navigation';
import { customersService } from '@/features/customers/services/customers.service';
import { itemsService, type ItemRow } from '@/features/inventory/services/items.service';
import { registersService, type Registers } from '@/features/registers/services/registers.service';
import { salesService, type SaleRow } from '@/features/sales/services/sales.service';
import { onboardingService } from '@/features/onboarding/services/onboarding.service';
import type { OnboardingState } from '@/features/onboarding/types/onboarding.types';
import { reportsService } from '@/features/reports/services/reports.service';
import { organizationService } from '@/features/organization/services/organization.service';
import type { Organization } from '@/features/organization/types/organization.types';
import { session } from '@/services/session';
import { releasesService } from '@/features/releases/services/releases.service';
import { CASHIER, openShop, OWNER } from '@/test/open-shop';
import { AppShell } from './AppShell';
// The routes load the pages on demand, which takes longer the first time than the tests wait.
import '@/app/pages/HomePage';
import '@/app/pages/SettingsPage';
import '@/features/onboarding/pages/GettingStartedPage';

vi.setConfig({ testTimeout: 30_000 });

const state = { tenantName: 'Siva Mart', currentStep: 3, completedSteps: [1, 2], completed: false, currencyTax: { currency: 'INR' } } as unknown as OnboardingState;
const organization = {
  id: 'm1', tenantId: 't1', slug: 'siva-mart', name: 'Siva Mart', status: 'active',
  permissions: OWNER, allBranches: true, currency: 'INR', onboardingCompleted: true,
  subscription: { planName: 'Premium', status: 'trialing', trialDaysLeft: 9, maxStores: null, maxPeople: null, features: ['reports', 'imports', 'roles', 'support'] },
} as unknown as Organization;

beforeEach(() => {
  localStorage.clear();
  session.setBusiness({ id: 't1', slug: 'siva-mart' });
  vi.spyOn(onboardingService, 'getOnboardingState').mockResolvedValue(state);
  vi.spyOn(organizationService, 'list').mockResolvedValue([organization]);
  vi.spyOn(releasesService, 'list').mockResolvedValue({ latestId: null, unreadId: null, items: [] });
  vi.spyOn(itemsService, 'list').mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
});
afterEach(() => {
  session.end();
  vi.restoreAllMocks();
});

function start(path: string) {
  const auth = { status: 'signedIn', user: { id: 'u1', name: 'Asha Kumar', email: 'a@b.co', role: 'owner' }, signOut: vi.fn() } as unknown as Auth;
  const router = createMemoryRouter([{ element: <AppShell />, children: appRoutes }], { initialEntries: [path] });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AuthContext value={auth}><RouterProvider router={router} /></AuthContext>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), at: () => router.state.location.pathname + router.state.location.search };
}

it('shows the progress and the next step of the open business', async () => {
  const { user, at } = start('/getting-started');
  expect(await screen.findByRole('heading', { name: 'Welcome, Asha Kumar!' })).toBeVisible();
  expect(screen.getByText('2/7 Steps Completed')).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Build your inventory' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Configure tax settings (completed)' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Siva Mart' })).toHaveAttribute('href', '/organizations');
  expect(screen.getByRole('link', { name: 'Setup', current: 'page' })).toBeVisible();

  await user.click(screen.getByRole('button', { name: /Build your inventory/ }));
  expect(screen.getByRole('button', { name: 'Import Items' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Manage store preferences' }));
  await user.click(screen.getByRole('button', { name: 'Set Preferences' }));
  await waitFor(() => expect(at()).toBe('/settings/billing-preferences'));
});

it('skips an optional step and goes on to the next open one', async () => {
  const skip = vi.spyOn(onboardingService, 'skipStep').mockResolvedValue({ ...state, completedSteps: [1, 2, 6] });
  const { user } = start('/getting-started');
  await user.click(await screen.findByRole('button', { name: /Set up POS register/ }));
  await user.click(screen.getByRole('button', { name: 'Skip for now' }));
  expect(await screen.findByText('3/7 Steps Completed')).toBeVisible();
  expect(skip).toHaveBeenCalledWith(6);
  expect(screen.getByRole('heading', { name: 'Build your inventory' })).toBeVisible();
});

it('opens the parts from the top bar, and their pages from the tabs', async () => {
  const { user, at } = start('/inventory/items');
  await screen.findByRole('heading', { name: 'Active Items' });
  // Wide screens have the menu on top, phones at the bottom.
  const [top, bottom] = screen.getAllByRole('navigation', { name: 'Main menu' }) as [HTMLElement, HTMLElement];
  await waitFor(() => expect(within(top).getAllByRole('link').map((link) => link.textContent)).toEqual(['Today', 'Sell', 'Stock', 'Customers', 'Reports', 'Settings']));
  expect(within(bottom).getAllByRole('link').map((link) => link.textContent)).toEqual(['Today', 'Stock', 'Sell', 'Customers', 'Reports']);
  expect(within(top).getByRole('link', { name: 'Stock', current: true })).toBeVisible();
  const tabs = within(screen.getByRole('navigation', { name: 'Pages of Stock' }));
  expect(tabs.getByRole('link', { name: 'Items' })).toHaveAttribute('aria-current', 'page');
  await user.click(tabs.getByRole('link', { name: 'Adjustments' }));
  await waitFor(() => expect(at()).toBe('/inventory/adjustments'));
  await user.click(within(top).getByRole('link', { name: 'Reports' }));
  await waitFor(() => expect(at()).toBe('/reports/sales'));
  expect(await screen.findByRole('navigation', { name: 'Pages of Reports' })).toBeVisible();
});

it('has a page behind every entry of the menu', () => {
  const routes = [...appRoutes, ...posRoutes];
  const missing = ALL_PAGES.filter(({ to = '' }) => matchRoutes(routes, to)?.at(-1)?.route.path === '*');
  expect(missing.map(({ label }) => label)).toEqual([]);
});

it('finds pages, actions, items and bills in one box', async () => {
  vi.spyOn(itemsService, 'list').mockResolvedValue({ items: [{ id: 'i9', name: 'Invoice Book', sku: 'IB', sellingPrice: 60 } as ItemRow], total: 1, page: 1, pageSize: 25 });
  vi.spyOn(customersService, 'list').mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
  vi.spyOn(salesService, 'list').mockResolvedValue({ items: [{ id: 's7', number: 'C1/26-27/00007', customer: 'Invo Traders', total: 91 } as SaleRow], total: 1, page: 1, pageSize: 25 });
  vi.spyOn(registersService, 'list').mockResolvedValue({ registers: [{ id: 'g1', name: 'Counter 1', session: { id: 'x1' } }], branches: [] } as unknown as Registers);
  const { user, at } = start('/roadmap');
  await user.click(await screen.findByRole('button', { name: 'Find or do' }));
  const field = await screen.findByRole('combobox', { name: 'Find or do' });
  await user.type(field, 'invo');
  expect(await screen.findByRole('option', { name: /C1\/26-27\/00007/ })).toBeVisible();
  expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Invoices', 'Invoice BookIB · ₹60.00', 'C1/26-27/00007Invo Traders · ₹91.00']);
  await user.keyboard('{ArrowDown}{Enter}');
  await waitFor(() => expect(at()).toBe('/inventory/items?item=i9'));
  await user.keyboard('{Control>}k{/Control}');
  await user.type(await screen.findByRole('combobox', { name: 'Find or do' }), 'close reg');
  expect(await screen.findByRole('option', { name: /Close register Counter 1/ })).toHaveAttribute('aria-selected', 'true');
  await user.keyboard('{Escape}');
});

it('says so when items, customers and bills cannot be searched', async () => {
  vi.spyOn(itemsService, 'list').mockRejectedValue(new Error('offline'));
  const { user } = start('/roadmap');
  await user.click(await screen.findByRole('button', { name: 'Find or do' }));
  await user.type(await screen.findByRole('combobox', { name: 'Find or do' }), 'soap');
  expect(await screen.findByText(/could not be searched/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Try again' })).toBeVisible();
});

it('has settings, plan and look in the account menu', async () => {
  const { user, at } = start('/roadmap');
  const account = await screen.findByRole('button', { name: 'Account: Asha Kumar' });
  await screen.findByRole('link', { name: 'Siva Mart' });
  await user.click(account);
  expect(await screen.findByRole('menuitem', { name: /Premium plan.*Trial, 9 days left/ })).toHaveAttribute('href', '/organization/billing/t1');
  await user.click(screen.getByRole('menuitemcheckbox', { name: 'Dark look' }));
  expect(localStorage.getItem('theme')).toBe('dark');
  await user.click(screen.getByRole('menuitem', { name: 'Settings' }));
  await waitFor(() => expect(at()).toBe('/settings'));
  const tabs = within(await screen.findByRole('navigation', { name: 'Pages of Settings' }));
  await user.click(tabs.getByRole('link', { name: 'Roles' }));
  await waitFor(() => expect(at()).toBe('/settings/roles'));
  expect(await tabs.findByRole('link', { name: 'Roles', current: 'page' })).toBeVisible();
});

it('starts with the business profile', async () => {
  const { user } = start('/getting-started');
  await user.click(await screen.findByRole('button', { name: 'Create a Store (completed)' }));
  expect(screen.getByRole('button', { name: 'Manage Business Profile' })).toBeVisible();
  // In the tip and in the links below.
  for (const link of screen.getAllByRole('link', { name: 'Invite Users' })) expect(link).toHaveAttribute('href', '/settings/users/invite');
});

it('starts an owner with the setup, the registers, the bills on hold and the real sales', async () => {
  vi.spyOn(reportsService, 'options').mockResolvedValue({ stores: [], today: '2026-12-25' });
  const sales = vi.spyOn(reportsService, 'sales').mockImplementation(({ from }) => Promise.resolve({ totals: { bills: from === '2026-12-01' ? 40 : 3, sales: 0, returns: 0, net: from === '2026-12-01' ? 9000 : 450.5, tax: 0 }, days: [], payments: from === '2026-12-01' ? [] : [{ method: 'upi', received: 300, refunded: 0, net: 300 }] }));
  vi.spyOn(registersService, 'list').mockResolvedValue({ registers: [
    { id: 'g1', name: 'Counter 1', branch: 'Main', active: true, session: { id: 'x1', openedAt: '2026-12-25T03:30:00Z', openedBy: 'Ravi' } }, { id: 'g2', name: 'Counter 2', branch: 'Main', active: true, session: null },
  ], branches: [] } as unknown as Registers);
  vi.spyOn(salesService, 'held').mockResolvedValue({ items: [{ id: 'h1', name: 'Blue shirt', heldAt: '2026-12-25T04:00:00Z', register: 'Counter 1', cashier: 'Ravi', itemsCount: 2, total: 81.9 }] });
  const low = vi.spyOn(itemsService, 'list').mockResolvedValue({ items: [{ id: 'i1', name: 'Milk Bread', kind: 'goods', active: true, sku: '', variantsCount: 0, category: '', unit: 'Packet', sellingPrice: 45, costPrice: 30, onHand: 2, reorderPoint: 5, lowVariants: 1, thumbnail: null }], total: 7, page: 1, pageSize: 5 });
  const { user, at } = start('/');
  expect(await screen.findByRole('heading', { name: 'Low stock (7)' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Milk Bread' })).toHaveAttribute('href', '/inventory/items?show=low&item=i1');
  expect(low).toHaveBeenCalledWith({ search: '', status: 'low', page: 1, pageSize: 5 }, expect.anything());
  expect(await screen.findByText('₹450.50')).toBeVisible();
  for (const text of ['₹9,000.00', '3 bills today', '40 bills', '₹300.00']) expect(screen.getByText(text)).toBeVisible();
  expect(sales.mock.calls.map(([query]) => query)).toEqual([{ from: '2026-12-25', to: '2026-12-25' }, { from: '2026-12-01', to: '2026-12-25' }].map((days) => ({ ...days, branchId: undefined })));
  expect(await screen.findByText('2 of 7 done')).toBeVisible();
  expect(screen.getByRole('link', { name: /Build your inventory/ })).toHaveAttribute('href', '/inventory/items/new');
  expect(screen.queryByRole('link', { name: /Create a Store/ })).toBeNull();
  expect(await screen.findByText('Blue shirt')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Bill on Counter 1' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Open Counter 2' }));
  expect(await screen.findByRole('dialog', { name: 'Open Counter 2' })).toBeVisible();
  expect(at()).toBe('/');
});

it('shows a cashier only what a cashier may use', async () => {
  openShop(CASHIER);
  vi.spyOn(registersService, 'list').mockResolvedValue({ registers: [], branches: [] });
  vi.spyOn(customersService, 'list').mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
  vi.spyOn(salesService, 'list').mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
  const { user } = start('/');
  expect(await screen.findByText(/You need a register/)).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Add Register' })).toBeNull();
  const top = within(screen.getAllByRole('navigation', { name: 'Main menu' })[0] as HTMLElement);
  expect(top.getAllByRole('link').map((link) => link.textContent)).toEqual(['Today', 'Sell', 'Stock', 'Customers']);
  for (const name of ['Sales so far', 'Set up your shop']) expect(screen.queryByRole('heading', { name })).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Account: Asha Kumar' }));
  expect(await screen.findByRole('menuitem', { name: 'My profile' })).toBeVisible();
  for (const name of ['Settings', /plan/]) expect(screen.queryByRole('menuitem', { name })).toBeNull();
  expect(screen.queryByRole('link', { name: 'Settings', hidden: true })).toBeNull();
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Find or do' }));
  await user.type(await screen.findByRole('combobox', { name: 'Find or do' }), 'users');
  expect(await screen.findByText('Nothing found')).toBeVisible();
});
