import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { AuthContext, type Auth } from './hooks/auth-context';
import { AcceptInvitePage } from './pages/AcceptInvitePage';
import { accountService } from './services/account.service';

vi.setConfig({ testTimeout: 30_000 });
vi.mock('./services/account.service', () => ({
  accountService: {
    acceptInvitation: vi.fn(), changePassword: vi.fn(),
  },
}));
const service = vi.mocked(accountService);
beforeEach(() => vi.resetAllMocks());

function SignInStub() {
  return <p>{(useLocation().state as { message?: string } | null)?.message}</p>;
}
function Address() {
  const { pathname, search } = useLocation();
  return <output data-testid="address">{pathname + search}</output>;
}
function start(path: string, state?: unknown) {
  const auth: Auth = { status: 'signedOut', user: null, signIn: vi.fn(), signedInAs: vi.fn(), signOut: vi.fn(), retry: vi.fn(), updateUser: vi.fn() };
  const pages = {
    '/organization/login': <SignInStub />,
    '/invitations/accept': <AcceptInvitePage />,
  };
  const [pathname = '', search] = path.split('?');
  const router = createMemoryRouter(
    Object.entries(pages).map(([p, page]) => ({ path: p, element: <><Address />{page}</> })),
    { initialEntries: [{ pathname, ...(search ? { search: `?${search}` } : {}), state }] },
  );
  render(<AuthContext value={auth}><RouterProvider router={router} /></AuthContext>);
  return userEvent.setup();
}
const address = () => screen.getByTestId('address').textContent;
const button = (name: string) => screen.getByRole('button', { name });

it('accept invite strips token, checks matching passwords, and goes to login', async () => {
  const user = start('/invitations/accept?token=inv-secret');
  await vi.waitFor(() => expect(address()).toBe('/invitations/accept'));
  await user.type(screen.getByLabelText(/Full name/), 'Asha');
  await user.type(screen.getByLabelText(/^Password/), 'long-enough-1');
  await user.type(screen.getByLabelText(/^Repeat password/), 'other');
  await user.click(button('Activate & continue'));
  expect(await screen.findByText('The passwords are different')).toBeVisible();
  await user.clear(screen.getByLabelText(/^Repeat password/));
  await user.type(screen.getByLabelText(/^Repeat password/), 'long-enough-1');
  await user.click(button('Activate & continue'));
  expect(await screen.findByText('Invitation accepted. Sign in to open your workspace.')).toBeVisible();
  expect(service.acceptInvitation).toHaveBeenCalledWith({
    token: 'inv-secret',
    name: 'Asha',
    password: 'long-enough-1',
  });
});

it('accept invite without a token explains it is invalid', () => {
  start('/invitations/accept');
  expect(screen.getByText('Invitation link is invalid')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Back to sign in' })).toBeVisible();
});
