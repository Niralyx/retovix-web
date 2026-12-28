import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { AuthContext, type Auth } from '@/features/auth/hooks/auth-context';
import { OrganizationBillingPage } from './pages/OrganizationBillingPage';
import { organizationService } from './services/organization.service';
import type { Organization, Plan, Subscription } from './types/organization.types';

const auth = { status: 'signedIn', user: { id: 'u1', name: 'Asha', email: 'asha@example.com', phone: '+919840112233' } } as unknown as Auth;
const plan = (code: Plan['code'], name: string, monthlyMinor: number): Plan => ({ code, name, currency: 'INR', monthlyMinor, yearlyMinor: monthlyMinor * 0.8, trialDays: 15, maxStores: 1, maxPeople: 2, features: [] });
const PLANS = [plan('free', 'Free', 0), plan('standard', 'Standard', 50_000), plan('professional', 'Professional', 100_000)];

let subscription: Subscription;
beforeEach(() => {
  vi.restoreAllMocks();
  subscription = {
    plan: 'professional', planName: 'Professional', billing: 'yearly', status: 'trialing', trialEndsAt: '2027-01-05T18:29:59.000Z', trialDaysLeft: 8, trialUsed: false, request: null,
    locations: 2, currency: 'INR', perMonthMinor: 160_000, perPeriodMinor: 1_920_000, maxStores: 5, maxPeople: 25, features: [],
  };
  vi.spyOn(organizationService, 'plans').mockResolvedValue(PLANS);
  vi.spyOn(organizationService, 'list').mockImplementation(() => Promise.resolve([{ tenantId: 't1', name: 'Siva Mart', status: 'active', subscription } as Organization]));
});
function start(changes: Partial<Subscription> = {}) {
  subscription = { ...subscription, ...changes };
  const router = createMemoryRouter([{ path: '/billing/:organizationId', element: <OrganizationBillingPage /> }], { initialEntries: ['/billing/t1'] });
  render(<QueryClientProvider client={new QueryClient()}><AuthContext value={auth}><RouterProvider router={router} /></AuthContext></QueryClientProvider>);
}
const names = () => within(screen.getByRole('main')).getAllByRole('button', { name: /^(Ask|Switch)/ }).map((button) => button.getAttribute('aria-label'));

it('asks for the plan of the trial, and takes the request back', async () => {
  const ask = vi.spyOn(organizationService, 'askForPlan').mockImplementation((_id, { plan: code, billing }) => {
    subscription = { ...subscription, request: { plan: code, planName: 'Professional', billing, at: '2026-12-28T05:00:00.000Z' } };
    return Promise.resolve(subscription);
  });
  const cancel = vi.spyOn(organizationService, 'cancelPlanRequest').mockImplementation(() => {
    subscription = { ...subscription, request: null };
    return Promise.resolve(subscription);
  });
  start();
  const button = await screen.findByRole('button', { name: 'Ask for Professional' });
  expect(names()).toEqual(['Switch to Free', 'Switch to Standard', 'Ask for Professional']);
  await userEvent.click(button);
  const dialog = await screen.findByRole('dialog', { name: 'Ask for Professional' });
  expect(within(dialog).getByText('₹19,200 + tax')).toBeVisible();
  expect(within(dialog).getByText('per year for 2 locations')).toBeVisible();
  await userEvent.type(within(dialog).getByLabelText(/^Message/), ' Call after 4 ');
  await userEvent.click(within(dialog).getByRole('button', { name: 'Send Request' }));
  expect(await screen.findByText('You asked for Professional, billed yearly')).toBeVisible();
  expect(ask).toHaveBeenCalledWith('t1', { plan: 'professional', billing: 'yearly', phone: '+919840112233', note: 'Call after 4' });
  expect(screen.getByRole('button', { name: 'Asked for Professional' })).toBeDisabled();
  await userEvent.click(screen.getByRole('button', { name: 'Cancel Request' }));
  expect(await screen.findByRole('button', { name: 'Ask for Professional' })).toBeEnabled();
  expect(cancel).toHaveBeenCalledWith('t1');
});

it('asks for every paid plan after the trial, and Free stays a switch', async () => {
  start({ status: 'trial_ended', trialDaysLeft: 0, trialUsed: true });
  await screen.findByRole('button', { name: 'Ask for Standard' });
  expect(names()).toEqual(['Switch to Free', 'Ask for Standard', 'Ask for Professional']);
});

it('asks for each change of a paid plan', async () => {
  start({ status: 'active', trialEndsAt: null, trialDaysLeft: 0 });
  await screen.findByRole('button', { name: 'Ask for Free' });
  expect(names()).toEqual(['Ask for Free', 'Ask for Standard', 'Switch to Professional']);
  expect(screen.getByRole('button', { name: 'Switch to Professional' })).toBeDisabled();
  // The same plan, billed in another way.
  await userEvent.click(screen.getByRole('switch', { name: 'Bill yearly' }));
  await waitFor(() => expect(names()[2]).toBe('Ask for Professional'));
});
