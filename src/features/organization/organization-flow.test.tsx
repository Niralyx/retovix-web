import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { organizationRoutes } from '@/app/router/organization.routes';
import { AuthProvider, BusinessRoute, ProtectedRoute } from '@/features/auth';
import { api } from '@/services/api';
import { session } from '@/services/session';
// The routes load the pages on demand, which takes longer the first time than the tests wait.
import './index';
import { pendingSignup } from './store/pending-signup';

vi.setConfig({ testTimeout: 30_000 });

const account = {
  id: 'u1', email: 'asha@example.com', name: 'Asha Kumar', phone: '+919840112233',
  industry: 'grocery', state: 'Tamil Nadu', plan: 'professional', billing: 'yearly',
};
const subscription = {
  plan: 'professional', planName: 'Professional', billing: 'yearly', status: 'trialing', trialEndsAt: '2027-01-08T00:00:00.000Z',
  trialDaysLeft: 15, locations: 1, currency: 'INR', perMonthMinor: 129_900, perPeriodMinor: 1_558_800, maxStores: 5, maxPeople: 25, features: ['reports', 'imports', 'roles'],
};
const organization = {
  id: 'm1', tenantId: 't1', orgId: '60148273915', slug: 'siva-mart', name: 'Siva Mart', status: 'active', role: 'Owner', permissions: ['business.manage'], allBranches: true, currency: 'INR', isDefault: true, onboardingCompleted: false,
  country: 'IN', state: 'Tamil Nadu', createdAt: '2026-12-24T06:00:00.000Z', subscription, dashboardUrl: 'http://localhost:5173/?tenant=siva-mart',
};
const provisioning = (status: string, state: string) => ({
  tenantId: 't1', status, dashboardUrl: status === 'active' ? organization.dashboardUrl : null, steps: [{ code: 'database', label: 'Creating your private database', state }],
});

type Answer = { status?: number; data?: unknown; message?: string; code?: string; errors?: { field: string; message: string }[] };
/** Answers by "METHOD /path"; a list is used one after another and its last answer stays. */
let answers: Record<string, Answer | Answer[]>;
let calls: { key: string; body: unknown; headers: Headers }[];
const signedOut: Answer = { status: 401, code: 'UNAUTHENTICATED', message: 'Sign in to continue.' };
const signedIn = { 'POST /organization/auth/refresh': { data: { accessToken: 'token' } }, 'GET /organization/account': { data: account } };

beforeEach(() => {
  answers = {
    'POST /organization/auth/refresh': signedOut,
    'GET /organization/plans': { data: [{ code: 'professional', name: 'Professional', currency: 'INR', monthlyMinor: 159_900, yearlyMinor: 129_900, trialDays: 15, maxStores: 5, maxPeople: 25, features: ['reports'] }] },
    'POST /organization/auth/select-tenant': { data: { accessToken: 'token-t1', tenant: { id: 't1', slug: 'siva-mart' } } },
  };
  calls = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    const key = `${init.method ?? 'GET'} ${new URL(url).pathname.replace('/api', '')}`;
    calls.push({ key, body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined, headers: new Headers(init.headers) });
    const found = answers[key];
    const answer = Array.isArray(found) ? (found.length > 1 ? found.shift() : found[0]) : found;
    if (!answer) throw new Error(`No answer for ${key}`);
    const { status = 200, data = null, ...error } = answer;
    return new Response(JSON.stringify(status < 400 ? { success: true, message: 'OK', data } : { success: false, errors: [], ...error }), {
      status, headers: { 'Content-Type': 'application/json' },
    });
  }));
});
afterEach(() => {
  session.end();
  pendingSignup.clear();
  vi.unstubAllGlobals();
});

const sent = (key: string) => calls.filter((call) => call.key === key);

function start(path: string) {
  const router = createMemoryRouter([
    { element: <ProtectedRoute />, children: [{ element: <BusinessRoute />, children: [{ path: '/', element: <p>Dashboard</p> }] }] },
    ...organizationRoutes,
  ], { initialEntries: [path] });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  );
  const at = () => router.state.location.pathname + router.state.location.search;
  return { user: userEvent.setup(), at };
}

async function fillSignup(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText(/Full name/), 'Asha Kumar');
  await user.type(screen.getByLabelText(/^Email/), 'asha@example.com');
  await user.type(screen.getByLabelText(/^Password/), 'Mango-river-42');
  await user.click(screen.getByRole('combobox', { name: /Industry/ }));
  await user.click(screen.getByRole('option', { name: 'Grocery & Mini Mart' }));
  await user.type(screen.getByLabelText(/Mobile number/), '9840112233');
  await user.click(screen.getByRole('checkbox'));
  await user.click(screen.getByRole('button', { name: /Sign up for free/i }));
}

it('goes from a chosen plan through sign-up, code and business setup into the new business', async () => {
  Object.assign(answers, {
    'POST /organization/auth/signup': { data: { verificationId: 'v1', email: account.email, codeExpiresInSeconds: 600, resendAfterSeconds: 60 } },
    'POST /organization/auth/verify-email': [
      { status: 400, code: 'OTP_INVALID', message: 'This code is not correct.', errors: [{ field: 'code', message: 'This code is not correct.' }] },
      { data: { accessToken: 'token', user: account } },
    ],
    'POST /organizations': { data: provisioning('provisioning', 'running') },
    'GET /organizations/t1/provisioning': { data: provisioning('active', 'done') },
    'GET /organizations': { data: { tenants: [organization] } },
  });
  const { user, at } = start('/organization/signup?plan=professional&billing=yearly');
  expect(await screen.findByText('₹1,299 per location and month, billed yearly')).toBeVisible();
  await fillSignup(user);

  await waitFor(() => expect(at()).toBe('/organization/verify-email'));
  expect(sent('POST /organization/auth/signup')[0]?.body).toEqual({
    name: 'Asha Kumar', email: 'asha@example.com', password: 'Mango-river-42', industry: 'grocery', phone: '+919840112233',
    state: 'Tamil Nadu', terms: true, plan: 'professional', billing: 'yearly',
  });
  expect(JSON.stringify(sessionStorage)).not.toContain('Mango-river-42');
  expect(await screen.findByRole('button', { name: /Resend in \d+s/ })).toBeDisabled();
  await user.type(screen.getByLabelText(/Verification code/), '000000');
  await user.click(screen.getByRole('button', { name: 'Verify' }));
  expect(await screen.findByText('This code is not correct.')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Verify' }));

  await waitFor(() => expect(at()).toBe('/organization/setup?plan=professional&billing=yearly'));
  expect(pendingSignup.get()).toBeNull();
  await user.type(await screen.findByLabelText(/Business Name/), 'Siva Mart');
  await user.click(screen.getByRole('button', { name: 'Get Started' }));
  expect(await screen.findByText('Dashboard', undefined, { timeout: 5000 })).toBeVisible();
  expect(at()).toBe('/?tenant=siva-mart');
  expect(sent('POST /organization/auth/select-tenant').map((call) => call.body)).toEqual([{ tenantId: 't1' }]);

  const [created] = sent('POST /organizations');
  expect(created?.body).toMatchObject({
    vertical: 'retail', businessName: 'Siva Mart', phone: '+919840112233', businessType: 'grocery', country: 'IN',
    state: 'Tamil Nadu', fiscalYearStartMonth: 4, timezone: 'Asia/Kolkata', currency: 'INR', plan: 'professional', billing: 'yearly',
  });
  expect(created?.body).not.toHaveProperty('gstin');
  expect(created?.headers.get('Idempotency-Key')).toMatch(/^[0-9a-f-]{36}$/);
  expect(created?.headers.get('Authorization')).toBe('Bearer token');
});

it.each([
  ['email', 'An account already exists for this email address. Sign in or use a different email address to sign up.'],
  ['password', 'Your password is not secure. Please use a different password.'],
])('shows the server error of the %s field below it', async (field, message) => {
  answers['POST /organization/auth/signup'] = { status: 422, code: 'X', message, errors: [{ field, message }] };
  const { user, at } = start('/organization/signup');
  await fillSignup(user);
  expect(await screen.findByText(message)).toBeVisible();
  expect(screen.getByLabelText(field === 'email' ? /^Email/ : /^Password/)).toBeInvalid();
  expect(at()).toBe('/organization/signup');
});

it('asks to sign in, then returns to the page that was wanted', async () => {
  Object.assign(answers, {
    'POST /organization/auth/login': [{ status: 401, code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' }, { data: { accessToken: 'token' } }],
    'GET /organization/account': { data: account },
    'GET /organizations': { data: { tenants: [organization] } },
  });
  const { user, at } = start('/organizations');
  await user.type(await screen.findByLabelText(/^Email/), 'asha@example.com');
  await user.type(screen.getByLabelText(/^Password/), 'Mango-river-42');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText('Email or password is incorrect.')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(await screen.findByText('Siva Mart')).toBeVisible();
  expect(at()).toBe('/organizations');
});

it.each([
  ['none', [], '/organization/setup'],
  ['one', [organization], '/?tenant=siva-mart'],
  ['one with a finished setup', [{ ...organization, onboardingCompleted: true }], '/?tenant=siva-mart'],
  ['one that is suspended', [{ ...organization, status: 'suspended', dashboardUrl: null }], '/organizations'],
  ['several', [organization, { ...organization, id: 'm2', tenantId: 't2', name: 'Siva Cafe' }], '/organizations'],
])('opens the right page after signing in with %s', async (_, tenants, page) => {
  Object.assign(answers, {
    'POST /organization/auth/login': { data: { accessToken: 'token' } },
    'GET /organization/account': { data: account },
    'GET /organizations': { data: { tenants } },
  });
  const { user, at } = start('/organization/login');
  await user.type(await screen.findByLabelText(/^Email/), 'asha@example.com');
  await user.type(screen.getByLabelText(/^Password/), 'Mango-river-42');
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
  await waitFor(() => expect(at()).toBe(page));
});

it('opens a business from the list, and stays there when it cannot', async () => {
  Object.assign(answers, signedIn, {
    'GET /organizations': { data: { tenants: [organization, { ...organization, id: 'm2', tenantId: 't2', name: 'Siva Cafe' }] } },
    'POST /organization/auth/select-tenant': [{ status: 404, code: 'NOT_FOUND', message: 'Not found.' }, { data: { accessToken: 'token-t1', tenant: { id: 't1', slug: 'siva-mart' } } }],
  });
  const { user, at } = start('/organizations');
  expect((await screen.findAllByText('Professional trial: 15 days left'))[0]).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Open shop Siva Mart' }));
  await waitFor(() => expect(sent('POST /organization/auth/select-tenant')).toHaveLength(1));
  expect(at()).toBe('/organizations');
  await user.click(await screen.findByRole('button', { name: 'Open shop Siva Mart' }));
  await waitFor(() => expect(at()).toBe('/?tenant=siva-mart'));
});

it('leads signed-in people from a plan straight to a new business', async () => {
  Object.assign(answers, signedIn);
  const { at } = start('/organization/signup?plan=standard&billing=monthly');
  await waitFor(() => expect(at()).toBe('/organization/setup?plan=standard&billing=monthly'));
  expect(await screen.findByText('Standard trial')).toBeVisible();
});

it('changes the plan and shows why it cannot', async () => {
  const plan = (code: string, name: string, monthlyMinor: number, yearlyMinor: number) => ({ code, name, currency: 'INR', monthlyMinor, yearlyMinor, trialDays: 15, maxStores: 1, maxPeople: 5, features: [] });
  Object.assign(answers, signedIn, {
    'GET /organizations': { data: { tenants: [organization] } },
    'GET /organization/plans': { data: [plan('professional', 'Professional', 159_900, 129_900), plan('premium', 'Premium', 259_900, 209_900)] },
    'PATCH /organizations/t1/subscription': [
      { status: 402, code: 'PAYMENT_REQUIRED', message: 'The free trial has ended.' },
      { data: { ...subscription, plan: 'premium', planName: 'Premium', billing: 'monthly' } },
    ],
  });
  const { user } = start('/organization/billing/t1');
  expect(await screen.findByText(/₹15,588 \+ tax per year for 1 location\./)).toBeVisible();
  await user.click(screen.getByRole('switch', { name: 'Bill yearly' }));
  await user.click(screen.getByRole('button', { name: 'Switch to Premium' }));
  expect(await screen.findByText('The free trial has ended.')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Switch to Premium' }));
  await waitFor(() => expect(sent('GET /organizations')).toHaveLength(2));
  expect(sent('PATCH /organizations/t1/subscription')[1]?.body).toEqual({ plan: 'premium', billing: 'monthly' });
});

it('sets a new password from the email link without leaving the token in the address', async () => {
  answers['POST /organization/auth/reset-password'] = {};
  const { user, at } = start('/organization/reset-password?token=secret-token');
  await waitFor(() => expect(at()).toBe('/organization/reset-password'));
  await user.type(await screen.findByLabelText(/^New password/), 'Another-tree-91');
  await user.type(screen.getByLabelText(/^Repeat the password/), 'Another-tree-91');
  await user.click(screen.getByRole('button', { name: 'Save password' }));
  expect(await screen.findByText('Password changed. Sign in with the new one.')).toBeVisible();
  expect(sent('POST /organization/auth/reset-password')[0]?.body).toEqual({ token: 'secret-token', password: 'Another-tree-91' });
});

it('leads the old business list to my organizations', async () => {
  Object.assign(answers, signedIn, { 'GET /organizations': { data: { tenants: [organization] } } });
  const { at } = start('/select-business');
  expect(await screen.findByText('Siva Mart')).toBeVisible();
  expect(at()).toBe('/organizations');
});

const cafe = { ...organization, id: 'm2', tenantId: 't2', slug: 'siva-cafe', name: 'Siva Cafe', dashboardUrl: 'http://localhost:5173/?tenant=siva-cafe' };

it('a dashboard link opens its own business, also while another one is open', async () => {
  Object.assign(answers, signedIn, {
    'POST /organization/auth/refresh': { data: { accessToken: 'token-t1', tenant: { id: 't1', slug: 'siva-mart' } } },
    'GET /organizations': { data: { tenants: [organization, cafe] } },
    'POST /organization/auth/select-tenant': { data: { accessToken: 'token-t2', tenant: { id: 't2', slug: 'siva-cafe' } } },
  });
  session.setBusiness({ id: 't1', slug: 'siva-mart' });
  const { at } = start('/?tenant=siva-cafe');
  expect(await screen.findByText('Dashboard')).toBeVisible();
  expect(at()).toBe('/?tenant=siva-cafe');
  expect(sent('POST /organization/auth/select-tenant').map((call) => call.body)).toEqual([{ tenantId: 't2' }]);
  expect(session.getToken()).toBe('token-t2');
});

it('a reload keeps the open business, and one that may not be opened any more leads to the list', async () => {
  Object.assign(answers, signedIn, {
    'POST /organization/auth/refresh': [{ data: { accessToken: 'token-t1', tenant: { id: 't1', slug: 'siva-mart' } } }],
    'GET /organizations': { data: { tenants: [{ ...organization, status: 'suspended', dashboardUrl: null }, cafe] } },
  });
  session.setBusiness({ id: 't1', slug: 'siva-mart' });
  start('/');
  expect(await screen.findByText('Dashboard')).toBeVisible();
  expect(sent('POST /organization/auth/refresh')[0]?.body).toEqual({ tenantId: 't1' });
  cleanup();

  answers['POST /organization/auth/refresh'] = { data: { accessToken: 'token', tenant: null } };
  const { at } = start('/');
  await waitFor(() => expect(at()).toBe('/organizations'));
  expect(session.getBusiness()).toBeNull();
});

it('a renewal that ends after switching does not bring the old business back', async () => {
  session.setBusiness({ id: 't1', slug: 'siva-mart' });
  answers['POST /organization/auth/refresh'] = { data: { accessToken: 'token-t1', tenant: { id: 't1', slug: 'siva-mart' } } };
  const renewed = api.refresh();
  session.setToken('token-t2');
  session.setBusiness({ id: 't2', slug: 'siva-cafe' });
  expect(await renewed).toBe('token-t2');
  expect(session.getBusiness()?.id).toBe('t2');
});

it('keeps saved logins out of the sign-in fields until the person enters the form', async () => {
  const { user } = start('/organization/login');
  const email = await screen.findByLabelText(/^Email/);
  const password = screen.getByLabelText(/^Password/);
  expect([email, password].map((field) => field.hasAttribute('readonly'))).toEqual([true, true]);
  await user.tab();
  // Both at once, so a chosen login fills both.
  expect([email, password].map((field) => field.hasAttribute('readonly'))).toEqual([false, false]);
  expect(email).toHaveAttribute('autocomplete', 'username');
  expect(password).toHaveAttribute('autocomplete', 'current-password');
});
