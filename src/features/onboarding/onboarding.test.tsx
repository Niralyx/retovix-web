import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { AuthContext, type Auth } from '@/features/auth/hooks/auth-context';
import { OnboardingWizardPage } from './pages/OnboardingWizardPage';
import { SelectBusinessPage } from './pages/SelectBusinessPage';
import { onboardingService } from './services/onboarding.service';
import type { OnboardingState, TenantsOverview } from './types/onboarding.types';

vi.setConfig({ testTimeout: 30_000 });

vi.mock('./services/onboarding.service', () => ({
  onboardingService: {
    listMyTenants: vi.fn(),
    selectTenant: vi.fn(),
    acceptInvitation: vi.fn(),
    getOnboardingState: vi.fn(),
    saveOnboarding: vi.fn(),
    toggleModule: vi.fn(),
    sendTestEmail: vi.fn(),
    sendStaffInvites: vi.fn(),
  },
}));

const service = vi.mocked(onboardingService);

const sampleOverview: TenantsOverview = {
  tenants: [
    {
      id: 'mem_01',
      tenantId: 'ten_bakery',
      name: 'Siva Bakery',
      slug: 'siva-bakery',
      businessType: 'bakery',
      businessTypeLabel: 'Bakery & Sweet Shop',
      status: 'active',
      role: 'Owner',
      branchesCount: 1,
      currency: 'INR',
      onboardingCompleted: false,
      onboardingStep: 1,
    },
  ],
  pendingInvitations: [
    {
      id: 'inv_01',
      token: 'tok-1',
      tenantName: 'Kovai Mart',
      branchName: 'Main',
      role: 'Manager',
      invitedBy: 'Priya',
      expiresAt: '2026-12-31T00:00:00Z',
    },
  ],
};

const sampleWizard: OnboardingState = {
  tenantId: 'ten_bakery',
  tenantName: 'Siva Bakery',
  businessType: 'bakery',
  currentStep: 1,
  completedSteps: [],
  completed: false,
  businessDetails: {
    displayName: 'Siva Bakery',
    legalName: 'Siva Foods Pvt Ltd',
    taxNumber: '',
    phone: '+919840112233',
    email: 'owner@sivabakery.in',
    address: { country: 'IN', state: 'Tamil Nadu', city: 'Chennai', line1: '10 Anna Salai', line2: '', postalCode: '600002' },
  },
  currencyTax: {
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    taxEnabled: true,
    taxName: 'GST',
    taxRatePercent: 5,
    taxInclusive: true,
    currencyLocked: false,
  },
  branch: {
    branchName: 'Chennai Main',
    branchCode: 'CHE1',
    branchPhone: '+919840112233',
    openTime: '08:00',
    closeTime: '21:00',
    workingDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
  },
  modules: [
    { code: 'batch_expiry', name: 'Batch & Expiry', description: 'Track expiry.', release: 'R2', suggested: true, enabled: true },
  ],
  catalog: {
    categories: ['Breads'],
    starterProducts: [{ name: 'Bread', sku: 'B1', category: 'Breads', unit: 'piece', price: 45, taxRate: 5 }],
  },
  openingStock: { skipped: false, items: [] },
  emailSender: { mode: 'platform', host: '', port: 587, secure: true, username: '', fromName: 'Siva Bakery', fromEmail: 'owner@sivabakery.in', testSent: false },
  staffInvites: { skipped: false, invites: [] },
};

beforeEach(() => vi.resetAllMocks());

function LocationSpy() {
  const { pathname, search } = useLocation();
  return <output data-testid="location">{pathname + search}</output>;
}

function mount(initialEntry: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const auth: Auth = {
    status: 'signedIn',
    user: { id: 'u1', name: 'Karthik', email: 'k@siva.in', role: 'admin' },
    signIn: vi.fn(),
    signedInAs: vi.fn(),
    signOut: vi.fn(),
    retry: vi.fn(),
    updateUser: vi.fn(),
  };
  const router = createMemoryRouter(
    [
      { path: '/', element: <><LocationSpy /><div>DashboardHome</div></> },
      { path: '/select-business', element: <><LocationSpy /><SelectBusinessPage /></> },
      { path: '/onboarding', element: <><LocationSpy /><OnboardingWizardPage /></> },
    ],
    { initialEntries: [initialEntry] },
  );
  render(
    <QueryClientProvider client={qc}>
      <AuthContext value={auth}>
        <RouterProvider router={router} />
      </AuthContext>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it('lists admin-provisioned businesses and invitations without self-serve creation', async () => {
  service.listMyTenants.mockResolvedValue(sampleOverview);
  service.selectTenant.mockResolvedValue({ tenant: sampleOverview.tenants[0]! });
  service.getOnboardingState.mockResolvedValue(sampleWizard);
  const user = mount('/select-business');

  expect(await screen.findByText('Siva Bakery')).toBeVisible();
  expect(screen.getByText('Kovai Mart')).toBeVisible();
  expect(screen.queryByRole('button', { name: /Create business/ })).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Continue setup' }));
  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/onboarding'));
});

it('shows contact-support empty state when no workspace is assigned yet', async () => {
  service.listMyTenants.mockResolvedValue({ tenants: [], pendingInvitations: [] });
  mount('/select-business');

  expect(await screen.findByText('No workspace assigned yet')).toBeVisible();
  expect(screen.getByText(/contact Retovix support/i)).toBeVisible();
});

it('saves step 1 in onboarding wizard and advances to currency/tax step', async () => {
  service.getOnboardingState.mockResolvedValue(sampleWizard);
  service.saveOnboarding.mockImplementation(async (patch) => ({ ...sampleWizard, ...patch }));
  const user = mount('/onboarding');

  expect(await screen.findByText('Business identity & contact')).toBeVisible();
  await user.click(screen.getByRole('button', { name: /Save & continue/ }));
  expect(await screen.findByText('Currency locks after your first sale')).toBeVisible();
});
