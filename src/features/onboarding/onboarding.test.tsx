import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { AuthContext, type Auth } from '@/features/auth/hooks/auth-context';
import { OnboardingWizardPage } from './pages/OnboardingWizardPage';
import { onboardingService } from './services/onboarding.service';
import { ApiError } from '@/services/api-error';
import type { OnboardingState } from './types/onboarding.types';

vi.setConfig({ testTimeout: 30_000 });

vi.mock('./services/onboarding.service', () => ({
  onboardingService: {
    listMyTenants: vi.fn(),
    getOnboardingState: vi.fn(),
    saveStep: vi.fn(),
    skipStep: vi.fn(),
    sendTestEmail: vi.fn(),
    sendStaffInvites: vi.fn(),
  },
}));

const service = vi.mocked(onboardingService);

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
  openingStock: { items: [] },
  emailSender: { mode: 'platform', host: '', port: 587, secure: true, username: '', fromName: 'Siva Bakery', fromEmail: 'owner@sivabakery.in' },
  staffInvites: { invites: [] },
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

it('saves step 1 and goes on to currency and tax', async () => {
  service.getOnboardingState.mockResolvedValue(sampleWizard);
  service.saveStep.mockResolvedValue({ ...sampleWizard, currentStep: 2, completedSteps: [1] });
  const user = mount('/onboarding');

  expect(await screen.findByText('Business identity & contact')).toBeVisible();
  await user.click(screen.getByRole('button', { name: /Save & continue/ }));
  expect(await screen.findByText('Currency locks after your first sale')).toBeVisible();
  expect(service.saveStep).toHaveBeenCalledWith({ step: 1, values: sampleWizard.businessDetails });
});

it('shows server errors below the fields, also inside the address, and stays on the step', async () => {
  service.getOnboardingState.mockResolvedValue(sampleWizard);
  service.saveStep.mockRejectedValue(new ApiError('Check the marked fields.', {
    kind: 'http', status: 400, fieldErrors: { taxNumber: 'Enter a valid 15 digit GSTIN number', 'address.line1': 'Enter the address' },
  }));
  const user = mount('/onboarding');
  await user.click(await screen.findByRole('button', { name: /Save & continue/ }));
  expect(await screen.findByText('Enter a valid 15 digit GSTIN number')).toBeVisible();
  expect(screen.getByText('Enter the address')).toBeVisible();
  expect(screen.getByLabelText(/GSTIN/)).toBeInvalid();
  // The errors do not block the next attempt.
  service.saveStep.mockResolvedValue({ ...sampleWizard, currentStep: 2, completedSteps: [1] });
  await user.click(screen.getByRole('button', { name: /Save & continue/ }));
  expect(await screen.findByText('Currency locks after your first sale')).toBeVisible();
});

it('finishes only when every step is done, otherwise leads to the open one', async () => {
  service.getOnboardingState.mockResolvedValue({ ...sampleWizard, currentStep: 8, completedSteps: [1, 3, 4, 5, 6, 7] });
  service.skipStep.mockResolvedValueOnce({ ...sampleWizard, currentStep: 2, completedSteps: [1, 3, 4, 5, 6, 7, 8] });
  const user = mount('/onboarding');
  await user.click(await screen.findByRole('button', { name: 'Skip for now' }));
  expect(await screen.findByText('Currency locks after your first sale')).toBeVisible();
  expect(service.skipStep).toHaveBeenCalledWith(8);
});

it('goes to the dashboard after the last step', async () => {
  service.getOnboardingState.mockResolvedValue({ ...sampleWizard, currentStep: 8, completedSteps: [1, 2, 3, 4, 5, 6, 7] });
  service.skipStep.mockResolvedValue({ ...sampleWizard, currentStep: 8, completedSteps: [1, 2, 3, 4, 5, 6, 7, 8], completed: true });
  const user = mount('/onboarding');
  await user.click(await screen.findByRole('button', { name: 'Skip for now' }));
  await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/'));
  expect(await screen.findByText('DashboardHome')).toBeVisible();
});
