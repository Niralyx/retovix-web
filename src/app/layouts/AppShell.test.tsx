import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, matchRoutes, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { appRoutes, posRoutes } from '@/app/router/app.routes';
import { AuthContext, type Auth } from '@/features/auth/hooks/auth-context';
import { ALL_PAGES } from '@/config/navigation';
import { itemsService } from '@/features/inventory/services/items.service';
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
  subscription: { planName: 'Premium', status: 'trialing', trialDaysLeft: 9 },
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

it('shows the progress, the next step and the plan of the open business', async () => {
  const { user, at } = start('/getting-started');
  expect(await screen.findByRole('heading', { name: 'Welcome, Asha Kumar!' })).toBeVisible();
  expect(screen.getByText('2/7 Steps Completed')).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Build your inventory' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Configure tax settings (completed)' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Siva Mart' })).toHaveAttribute('href', '/organizations');
  expect(screen.getByText(/currently on our Premium Trial/)).toBeVisible();
  expect(screen.getByRole('link', { name: 'Upgrade' })).toHaveAttribute('href', '/organization/billing/t1');
  expect(screen.getByRole('link', { name: 'Getting Started', current: 'page' })).toBeVisible();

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

it('switches the menu with the rail and collapses it', async () => {
  const { user, at } = start('/inventory/items');
  const menu = () => screen.getByRole('navigation', { name: 'Main menu' });
  await screen.findByRole('heading', { name: 'Active Items' });
  expect(within(menu()).getByRole('link', { name: 'Items' })).toHaveAttribute('aria-current', 'page');
  await user.click(within(menu()).getByRole('button', { name: 'Sales' }));
  expect(within(menu()).getByRole('link', { name: 'Invoices' })).toBeVisible();

  await user.click(screen.getByRole('link', { name: 'Registers' }));
  await waitFor(() => expect(at()).toBe('/channels/registers'));
  await waitFor(() => expect(within(menu()).queryByText('Inventory')).toBeNull());
  await user.click(screen.getByRole('button', { name: 'Collapse sidebar' }));
  expect(screen.queryByRole('navigation', { name: 'Main menu' })).toBeNull();
});

it('has a page behind every entry of the menu', () => {
  const routes = [...appRoutes, ...posRoutes];
  const missing = ALL_PAGES.filter(({ to = '' }) => matchRoutes(routes, to)?.at(-1)?.route.path === '*');
  expect(missing.map(({ label }) => label)).toEqual([]);
});

it('finds a page by name', async () => {
  const { user, at } = start('/inventory/items');
  await user.click(await screen.findByRole('button', { name: 'Search' }));
  await user.type(screen.getByRole('searchbox', { name: 'Page name' }), 'invoi{Enter}');
  await waitFor(() => expect(at()).toBe('/sales/invoices'));
});

it('opens the settings from the gear, with one open menu at a time', async () => {
  const { user, at } = start('/settings');
  expect(await screen.findByRole('heading', { name: 'All Settings' })).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings/business/profile');
  const menu = within(screen.getByRole('navigation', { name: 'Main menu' }));
  expect(menu.getByRole('link', { name: 'Profile' })).toBeVisible();
  expect(menu.queryByRole('link', { name: 'Users' })).toBeNull();
  expect(screen.queryByRole('searchbox')).toBeNull();
  await user.click(menu.getByRole('button', { name: 'Users & Roles' }));
  expect(menu.queryByRole('link', { name: 'Profile' })).toBeNull();
  expect(menu.getAllByRole('button', { expanded: true })).toHaveLength(1);
  await user.click(menu.getByRole('link', { name: 'Roles' }));
  await waitFor(() => expect(at()).toBe('/settings/roles'));
  // The menu of the page stays open, and a second click closes it.
  expect(await menu.findByRole('link', { name: 'Roles', current: 'page' })).toBeVisible();
  await user.click(menu.getByRole('button', { name: 'Users & Roles' }));
  expect(menu.queryByRole('button', { expanded: true })).toBeNull();
});

it('starts with the business profile', async () => {
  const { user } = start('/getting-started');
  await user.click(await screen.findByRole('button', { name: 'Create a Store (completed)' }));
  expect(screen.getByRole('button', { name: 'Manage Business Profile' })).toBeVisible();
  // In the tip and in the links below.
  for (const link of screen.getAllByRole('link', { name: 'Invite Users' })) expect(link).toHaveAttribute('href', '/settings/users/invite');
});

it('shows the quick start checklist on the pages of an owner until it is closed', async () => {
  vi.spyOn(organizationService, 'list').mockResolvedValue([{ ...organization, role: 'Owner', onboardingCompleted: false }]);
  const { user, at } = start('/inventory/items');
  const box = await screen.findByRole('region', { name: 'Quick Start Checklist' });
  expect(within(box).getByText('Next Step: Build your inventory')).toBeVisible();
  expect(within(box).queryByRole('list')).toBeNull();
  await user.click(within(box).getByRole('button', { name: /Quick Start Checklist/ }));
  expect(within(box).getByRole('link', { name: 'Create a Store (completed)' })).toHaveAttribute('href', '/settings/business/profile');
  expect(within(box).getByRole('link', { name: 'Build your inventory' })).toHaveAttribute('href', '/inventory/items/new');
  await user.click(within(box).getByRole('link', { name: 'Back to Getting Started' }));
  await waitFor(() => expect(at()).toBe('/getting-started'));
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Quick Start Checklist' })).toBeNull());

  await user.click(within(screen.getByRole('navigation', { name: 'Main menu' })).getByRole('link', { name: 'Items' }));
  await user.click(await screen.findByRole('button', { name: 'Close the checklist' }));
  expect(screen.queryByRole('region', { name: 'Quick Start Checklist' })).toBeNull();
});

it('starts an owner with the setup and the real sales of today and this month', async () => {
  vi.spyOn(reportsService, 'options').mockResolvedValue({ stores: [], today: '2026-12-25' });
  const sales = vi.spyOn(reportsService, 'sales').mockImplementation(({ from }) => Promise.resolve({ totals: { bills: from === '2026-12-01' ? 40 : 3, sales: 0, returns: 0, net: from === '2026-12-01' ? 9000 : 450.5, tax: 0 }, days: [], payments: [] }));
  start('/');
  expect(await screen.findByText('₹450.50')).toBeVisible();
  expect(screen.getByText('₹9,000.00')).toBeVisible();
  expect(sales.mock.calls.map(([query]) => query)).toEqual([{ from: '2026-12-25', to: '2026-12-25' }, { from: '2026-12-01', to: '2026-12-25' }].map((days) => ({ ...days, branchId: undefined })));
  expect(await screen.findByRole('button', { name: 'Continue setup' })).toBeVisible();
});

it('shows a cashier only what a cashier may use', async () => {
  openShop(CASHIER);
  const { user } = start('/');
  expect(await screen.findByRole('heading', { name: 'Welcome, Asha Kumar' })).toBeVisible();
  const menu = within(screen.getByRole('navigation', { name: 'Main menu' }));
  expect(menu.getAllByRole('link').map((link) => link.textContent)).toEqual(['Home', 'Billing', 'Items', 'Customers']);
  const parts = within(screen.getByRole('navigation', { name: 'Parts of the app' }));
  expect(parts.getAllByRole('link').map((link) => link.textContent)).toEqual(['Business', 'Registers']);
  for (const name of ['Settings', 'Getting Started']) expect(screen.queryByRole('link', { name })).toBeNull();
  expect(screen.queryByRole('region', { name: 'Plan' })).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Search' }));
  await user.type(screen.getByRole('searchbox', { name: 'Page name' }), 'item');
  expect(within(screen.getByRole('dialog')).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Items']);
});

it.each(['/inventory/items/new', '/settings/users', '/settings/business/profile', '/getting-started', '/reports/sales'])('a cashier who types %s sees that it is not for them', async (path) => {
  openShop(CASHIER);
  start(path);
  expect(await screen.findByRole('heading', { name: 'No access' })).toBeVisible();
});

it('a removed person is told so and leaves the shop', async () => {
  vi.spyOn(organizationService, 'list').mockResolvedValue([]);
  const { at } = start('/');
  await waitFor(() => expect(at()).toBe('/organizations'));
  expect(session.getBusiness()).toBeNull();
});
