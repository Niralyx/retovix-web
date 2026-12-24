import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { organizationService } from '@/features/organization/services/organization.service';
import { InviteUsersPage } from './pages/InviteUsersPage';
import { StorePreferencesPage } from './pages/StorePreferencesPage';
import { onboardingService } from './services/onboarding.service';
import type { OnboardingState } from './types/onboarding.types';

const state = {
  businessType: 'bakery', branch: { branchName: 'Chennai Main' }, staffInvites: { invites: [] },
  modules: [
    { code: 'batch_expiry', name: 'Batch and expiry', description: 'Track expiry.', suggested: true, enabled: true },
    { code: 'production', name: 'Production', description: 'Recipes.', suggested: false, enabled: false },
  ],
} as unknown as OnboardingState;

beforeEach(() => {
  vi.spyOn(onboardingService, 'getOnboardingState').mockResolvedValue(state);
  vi.spyOn(organizationService, 'list').mockResolvedValue([]);
});
afterEach(() => vi.restoreAllMocks());

function start(page: ReactElement) {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter>{page}</MemoryRouter></QueryClientProvider>);
  return userEvent.setup();
}

it('saves the modules that are switched on', async () => {
  const save = vi.spyOn(onboardingService, 'saveModules').mockResolvedValue(state);
  const user = start(<StorePreferencesPage />);
  await user.click(await screen.findByRole('switch', { name: 'Production' }));
  await user.click(screen.getByRole('switch', { name: 'Batch and expiry' }));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith(['production']));
});

it('keeps the list of people, with the first branch already filled in', async () => {
  const save = vi.spyOn(onboardingService, 'saveInvites').mockResolvedValue(state);
  const user = start(<InviteUsersPage />);
  await user.click(await screen.findByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Enter the email')).toBeVisible();
  await user.type(screen.getByLabelText(/^Email/), 'ravi@example.com');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith([{ email: 'ravi@example.com', role: 'Cashier', branchName: 'Chennai Main' }]));
});
