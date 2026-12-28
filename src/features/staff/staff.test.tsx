import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { ROUTES } from '@/config/routes';
import { AuthContext, type Auth } from '@/features/auth/hooks/auth-context';
import { organizationService } from '@/features/organization/services/organization.service';
import type { Subscription } from '@/features/organization/types/organization.types';
import { ApiError } from '@/services/api-error';
import { openShop } from '@/test/open-shop';
import { AcceptInvitePage } from './pages/AcceptInvitePage';
import { InviteUsersPage } from './pages/InviteUsersPage';
import { RolesPage } from './pages/RolesPage';
import { UsersPage } from './pages/UsersPage';
import { staffService, type Staff } from './services/staff.service';

vi.setConfig({ testTimeout: 30_000 });
vi.mock('./services/staff.service', () => ({
  staffService: { list: vi.fn(), roles: vi.fn(), invite: vi.fn(), resend: vi.fn(), withdraw: vi.fn(), change: vi.fn(), remove: vi.fn(), invitation: vi.fn(), accept: vi.fn() },
}));
const service = vi.mocked(staffService);

const access = { role: 'cashier', roleName: 'Cashier', branchIds: null, changeable: true };
const staff: Staff = {
  members: [
    { id: 'm1', name: 'Asha', email: 'asha@siva.in', role: 'owner', roleName: 'Owner', branchIds: null, changeable: false, self: true },
    { id: 'm2', name: 'Ravi', email: 'ravi@siva.in', ...access, branchIds: ['b1'], self: false },
  ],
  invitations: [{ id: 'i1', email: 'new@siva.in', ...access, invitedBy: 'Asha', expiresAt: '2026-12-30T10:00:00.000Z', expired: false }],
  roles: [{ code: 'manager', name: 'Manager', description: 'Runs the store' }, { code: 'cashier', name: 'Cashier', description: 'Bills' }],
  branches: [{ id: 'b1', name: 'Main' }, { id: 'b2', name: 'Second' }], allBranches: true, places: { used: 3, most: null, planName: 'Premium' },
};
const signedInAs = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
  openShop();
  service.list.mockResolvedValue(staff);
});

function start(path: string) {
  const auth = { status: 'signedOut', user: null, signedInAs } as unknown as Auth;
  const router = createMemoryRouter([
    { path: '/settings/users', element: <UsersPage /> }, { path: '/settings/users/invite', element: <InviteUsersPage /> }, { path: '/settings/roles', element: <RolesPage /> },
    { path: '/invitations/accept', element: <AcceptInvitePage /> }, { path: '/', element: <p>Home page</p> }, { path: '/organizations', element: <p>My organizations</p> },
  ], { initialEntries: [path] });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AuthContext value={auth}><ConfirmProvider><RouterProvider router={router} /></ConfirmProvider></AuthContext>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), at: () => router.state.location.pathname + router.state.location.search };
}

it('lists people and invitations, and offers changes only where they are allowed', async () => {
  service.remove.mockResolvedValue({ ...staff, members: staff.members.slice(0, 1) });
  const { user } = start('/settings/users');
  expect(await screen.findByRole('row', { name: /Asha \(you\).*Owner.*All stores.*Active/ })).toBeVisible();
  expect(screen.getByRole('row', { name: /new@siva.in.*Cashier.*Invited/ })).toBeVisible();
  expect(screen.queryByRole('button', { name: /Asha/ })).toBeNull();
  await user.click(screen.getByRole('button', { name: /Ravi/ }));
  await user.click(await screen.findByRole('menuitem', { name: 'Remove' }));
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Remove' }));
  await waitFor(() => expect(screen.queryByText('ravi@siva.in')).toBeNull());
  expect(service.remove).toHaveBeenCalledWith('m2');
});

it('changes the role of a person', async () => {
  service.change.mockResolvedValue(staff);
  const { user } = start('/settings/users');
  await user.click(await screen.findByRole('button', { name: /Ravi/ }));
  await user.click(await screen.findByRole('menuitem', { name: 'Change access' }));
  const dialog = within(await screen.findByRole('dialog'));
  await user.click(dialog.getByRole('combobox', { name: /Role/ }));
  await user.click(await screen.findByRole('option', { name: /Manager/ }));
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.change).toHaveBeenCalledWith('m2', { role: 'manager', branchIds: ['b1'] }));
});

it('invites as cashier of all stores unless chosen otherwise', async () => {
  service.invite.mockRejectedValueOnce(new ApiError('Check the fields', { kind: 'http', status: 400, fieldErrors: { 'invites.0.email': 'This person already works here' } })).mockResolvedValue(staff);
  const { user, at } = start('/settings/users/invite');
  await user.click(await screen.findByRole('button', { name: 'Send Invitations' }));
  expect(await screen.findByText('Enter the email')).toBeVisible();
  await user.type(screen.getByLabelText(/^Email/), 'ravi@siva.in');
  await user.click(screen.getByRole('button', { name: 'Send Invitations' }));
  expect(await screen.findByText('This person already works here')).toBeVisible();
  await user.type(screen.getByLabelText(/^Email/), 'x');
  await user.click(screen.getByRole('button', { name: 'Send Invitations' }));
  await waitFor(() => expect(at()).toBe('/settings/users'));
  expect(service.invite).toHaveBeenLastCalledWith([{ email: 'ravi@siva.inx', role: 'cashier', branchIds: null }]);
});

it('someone with one store of two gives only that one', async () => {
  service.list.mockResolvedValue({ ...staff, branches: staff.branches.slice(0, 1), allBranches: false });
  service.invite.mockResolvedValue(staff);
  const { user } = start('/settings/users/invite');
  await user.type(await screen.findByLabelText(/^Email/), 'ravi@siva.in');
  expect(screen.queryByRole('combobox', { name: /Stores/ })).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Send Invitations' }));
  await waitFor(() => expect(service.invite).toHaveBeenCalledWith([{ email: 'ravi@siva.in', role: 'cashier', branchIds: ['b1'] }]));
});

it('shows what each role may do', async () => {
  service.roles.mockResolvedValue({ permissions: [{ code: 'pos.use', name: 'Bill' }], roles: [{ code: 'cashier', name: 'Cashier', description: 'Bills', permissions: ['pos.use'], included: true }, { code: 'accountant', name: 'Accountant', description: 'Reads', permissions: [], included: false }] });
  start('/settings/roles');
  expect(await screen.findByRole('row', { name: 'Bill Yes No' })).toBeVisible();
});

const invitation = { businessName: 'Siva Mart', email: 'ravi@siva.in', roleName: 'Cashier', invitedBy: 'Asha', hasAccount: false };
const accepted = { accessToken: 'token', tenantId: 't1', user: { id: 'u2', name: 'Ravi', email: 'ravi@siva.in' } };

it('a new person sets a password and is in the shop', async () => {
  service.invitation.mockResolvedValue(invitation);
  service.accept.mockResolvedValue(accepted);
  vi.spyOn(organizationService, 'open').mockResolvedValue({ accessToken: 'shop-token', tenant: { id: 't1', slug: 'siva-mart' } });
  const { user, at } = start('/invitations/accept?token=secret');
  expect(await screen.findByRole('heading', { name: 'Join Siva Mart' })).toBeVisible();
  expect(at()).toBe('/invitations/accept');
  await user.type(screen.getByLabelText(/^Full name/), 'Ravi');
  await user.type(screen.getByLabelText(/^Password/), 'Mango-river-42');
  await user.type(screen.getByLabelText(/^Repeat password/), 'other');
  await user.click(screen.getByRole('button', { name: 'Join' }));
  expect(await screen.findByText('The passwords are different')).toBeVisible();
  expect(screen.getByText('Accept the Terms of Service and Privacy Policy')).toBeVisible();
  await user.clear(screen.getByLabelText(/^Repeat password/));
  await user.type(screen.getByLabelText(/^Repeat password/), 'Mango-river-42');
  await user.click(screen.getByRole('checkbox'));
  await user.click(screen.getByRole('button', { name: 'Join' }));
  expect(await screen.findByText('Home page')).toBeVisible();
  expect(service.accept).toHaveBeenCalledWith({ token: 'secret', name: 'Ravi', password: 'Mango-river-42', terms: true });
  expect(signedInAs).toHaveBeenCalledWith('token', accepted.user);
});

it('a person with an account only enters its password', async () => {
  service.invitation.mockResolvedValue({ ...invitation, hasAccount: true });
  service.accept.mockResolvedValue(accepted);
  vi.spyOn(organizationService, 'open').mockRejectedValue(new Error('offline'));
  const { user } = start('/invitations/accept?token=secret');
  await user.type(await screen.findByLabelText(/^Password/), 'Mango-river-42');
  expect(screen.queryByLabelText(/^Full name/)).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Join' }));
  // Joined, but the shop did not open: the list offers it again.
  expect(await screen.findByText('My organizations')).toBeVisible();
  expect(service.accept).toHaveBeenCalledWith({ token: 'secret', password: 'Mango-river-42' });
});

it('explains a link that does not work', async () => {
  service.invitation.mockRejectedValue(new ApiError('No', { kind: 'http', status: 400 }));
  start('/invitations/accept?token=old');
  expect(await screen.findByRole('heading', { name: 'This invitation does not work' })).toBeVisible();
});

it('shows how many places the plan has left, and invites nobody without one', async () => {
  service.list.mockResolvedValue({ ...staff, places: { used: 3, most: 5, planName: 'Standard' } });
  start('/settings/users');
  expect(await screen.findByText('3 of 5 places of the Standard plan are taken, with open invitations.')).toBeVisible();
});

it('points to larger plans when all places are taken', async () => {
  service.list.mockResolvedValue({ ...staff, places: { used: 2, most: 2, planName: 'Free' } });
  start('/settings/users/invite');
  expect(await screen.findByText(/The Free plan has places for 2 people/)).toBeVisible();
  expect(await screen.findByRole('link', { name: 'See plans' })).toHaveAttribute('href', ROUTES.subscription);
  expect(screen.getByRole('button', { name: 'Send Invitations' })).toBeDisabled();
});

it('invites nobody new after the trial', async () => {
  openShop(undefined, { subscription: { planName: 'Premium', status: 'trial_ended', features: ['roles'] } as unknown as Subscription });
  start('/settings/users/invite');
  expect(await screen.findByText(/Everyone here can go on working/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Send Invitations' })).toBeDisabled();
});
