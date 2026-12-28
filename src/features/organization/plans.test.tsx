import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { CASHIER, openShop, OWNER } from '@/test/open-shop';
import { TrialNote } from './components/TrialNote';
import { PlanRoute } from './components/PlanRoute';
import type { PlanFeature, Subscription } from './types/organization.types';
import { organizationService } from './services/organization.service';
import { planPoints } from './utils/plan-points';

beforeEach(() => vi.restoreAllMocks());

function start(features: PlanFeature[], permissions = OWNER, changes: Partial<Subscription> = {}) {
  openShop(permissions, { subscription: { planName: 'Free', status: 'active', maxStores: 1, maxPeople: 2, features, ...changes } as Subscription });
  const router = createMemoryRouter([{ element: <PlanRoute feature="reports" />, children: [{ path: '/', element: <p>The report</p> }] }, { path: '/settings/subscription', element: <p>Plans</p> }, { path: '/today', element: <><TrialNote /><p>Today</p></> }]);
  if (changes.status) void router.navigate('/today');
  render(<QueryClientProvider client={new QueryClient()}><RouterProvider router={router} /></QueryClientProvider>);
}

it('opens a page that the plan has', async () => {
  start(['reports']);
  expect(await screen.findByText('The report')).toBeVisible();
});

it('leads the owner to the plans, and tells others to ask the owner', async () => {
  start([]);
  expect(await screen.findByRole('button', { name: 'See Plans' })).toBeVisible();
  expect(screen.getByText('Reports are part of the Standard plan')).toBeVisible();
  expect(screen.queryByText('The report')).toBeNull();
});

it('gives nobody else a button that would not work', async () => {
  start([], CASHIER);
  expect(await screen.findByText(/Ask the owner of the business/)).toBeVisible();
  expect(screen.queryByRole('button')).toBeNull();
});

it('tells the owner three days before the trial ends, and after it', async () => {
  start([], OWNER, { status: 'trialing', trialDaysLeft: 3, trialEndsAt: '2026-12-31T10:00:00.000Z' });
  expect(await screen.findByText('Your free trial ends on 31 Dec 2026')).toBeVisible();
  expect(screen.getByRole('link', { name: 'See plans' })).toBeVisible();
  cleanup();
  start([], OWNER, { status: 'trial_ended', trialDaysLeft: 0, trialEndsAt: null });
  expect(await screen.findByText('Your free trial has ended')).toBeVisible();
});

it('says nothing early in the trial, or to staff', async () => {
  start([], OWNER, { status: 'trialing', trialDaysLeft: 4, trialEndsAt: '2026-12-31T10:00:00.000Z' });
  expect(await screen.findByText('Today')).toBeVisible();
  await waitFor(() => expect(vi.mocked(organizationService.list)).toHaveBeenCalled());
  expect(screen.queryByText(/free trial/)).toBeNull();
  cleanup();
  start([], CASHIER, { status: 'trial_ended', trialDaysLeft: 0, trialEndsAt: null });
  expect(await screen.findByText('Today')).toBeVisible();
  expect(screen.queryByText(/free trial/)).toBeNull();
});

it('says in words what a plan gives', () => {
  expect(planPoints({ maxStores: 1, maxPeople: 2, features: [] })).toEqual(['1 store', '2 people, with you', 'Billing, items, stock and GST bills', 'Manager and cashier roles']);
  expect(planPoints({ maxStores: null, maxPeople: null, features: ['reports', 'imports', 'roles', 'support'] })).toEqual([
    'Any number of stores', 'Any number of people', 'Billing, items, stock and GST bills', 'Sales, item and tax reports', 'Import from Excel and CSV', 'All roles, and access per store', 'Your questions answered first',
  ]);
});
