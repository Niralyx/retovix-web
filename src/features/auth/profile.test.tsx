import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { api } from '@/services/api';
import { ApiError } from '@/services/api-error';
import { AuthContext, type Auth } from './hooks/auth-context';
import { ProfilePage } from './pages/ProfilePage';

const updateUser = vi.fn();
const auth = { status: 'signedIn', user: { id: 'u1', name: 'Asha', email: 'a@b.co', phone: '' }, updateUser } as unknown as Auth;

it('saves the name and shows it everywhere', async () => {
  const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: { name: 'Asha K', phone: '' } });
  render(<AuthContext value={auth}><ProfilePage /></AuthContext>);
  await userEvent.clear(screen.getByLabelText(/^Name/));
  await userEvent.type(screen.getByLabelText(/^Name/), ' Asha K ');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(updateUser).toHaveBeenCalledWith({ name: 'Asha K', phone: '' }));
  expect(patch).toHaveBeenCalledWith('/organization/account', { name: 'Asha K' });
});

it('changes the password, and shows a wrong current one at its field', async () => {
  const post = vi.spyOn(api, 'post').mockRejectedValueOnce(new ApiError('Refused', { kind: 'http', status: 400, fieldErrors: { currentPassword: 'This password is not correct' } })).mockResolvedValue({});
  render(<AuthContext value={auth}><ProfilePage /></AuthContext>);
  await userEvent.type(screen.getByLabelText(/^Current password/), 'Mango-river-42');
  await userEvent.type(screen.getByLabelText(/^New password/), 'Another-tree-91');
  await userEvent.type(screen.getByLabelText(/^Repeat password/), 'Another-tree-91');
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
  expect(await screen.findByText('This password is not correct')).toBeVisible();
  expect(post).toHaveBeenCalledWith('/organization/auth/change-password', { currentPassword: 'Mango-river-42', password: 'Another-tree-91' });
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
  await waitFor(() => expect(screen.getByLabelText(/^Current password/)).toHaveValue(''));
});
