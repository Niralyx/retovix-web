import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { api } from '@/services/api';
import { ApiError } from '@/services/api-error';
import { AuthContext, type Auth } from './hooks/auth-context';
import { ProfilePage } from './pages/ProfilePage';
import { deviceName } from './utils/device-name';

const updateUser = vi.fn();
const auth = { status: 'signedIn', user: { id: 'u1', name: 'Asha', email: 'a@b.co', phone: '' }, updateUser } as unknown as Auth;
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const device = (id: string, userAgent: string, current = false) => ({ id, current, userAgent, ip: '10.0.0.7', signedInAt: '2026-12-20T05:00:00.000Z', lastUsedAt: '2026-12-21T05:00:00.000Z' });
let devices = [device('d2', PHONE), device('d1', WINDOWS, true), device('d3', '')];
const open = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ConfirmProvider><AuthContext value={auth}><ProfilePage /></AuthContext></ConfirmProvider></QueryClientProvider>);

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(api, 'get').mockImplementation(() => Promise.resolve({ data: devices }));
});

it('saves the name and shows it everywhere', async () => {
  const patch = vi.spyOn(api, 'patch').mockResolvedValue({ data: { name: 'Asha K', phone: '' } });
  open();
  await userEvent.clear(screen.getByLabelText(/^Name/));
  await userEvent.type(screen.getByLabelText(/^Name/), ' Asha K ');
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(updateUser).toHaveBeenCalledWith({ name: 'Asha K', phone: '' }));
  expect(patch).toHaveBeenCalledWith('/organization/account', { name: 'Asha K' });
});

it('changes the password, and shows a wrong current one at its field', async () => {
  const post = vi.spyOn(api, 'post').mockRejectedValueOnce(new ApiError('Refused', { kind: 'http', status: 400, fieldErrors: { currentPassword: 'This password is not correct' } })).mockResolvedValue({});
  open();
  await userEvent.type(screen.getByLabelText(/^Current password/), 'Mango-river-42');
  await userEvent.type(screen.getByLabelText(/^New password/), 'Another-tree-91');
  await userEvent.type(screen.getByLabelText(/^Repeat password/), 'Another-tree-91');
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
  expect(await screen.findByText('This password is not correct')).toBeVisible();
  expect(post).toHaveBeenCalledWith('/organization/auth/change-password', { currentPassword: 'Mango-river-42', password: 'Another-tree-91' });
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }));
  await waitFor(() => expect(screen.getByLabelText(/^Current password/)).toHaveValue(''));
});

it('shows where I am signed in, and signs out one device or all others', async () => {
  const remove = vi.spyOn(api, 'delete').mockImplementation((path) => {
    devices = devices.filter(({ id, current }) => current || (path.endsWith('/sessions') ? false : !path.endsWith(id)));
    return Promise.resolve({});
  });
  devices = [device('d2', PHONE), device('d1', WINDOWS, true), device('d3', ''), device('d4', WINDOWS)];
  open();
  const list = await screen.findByRole('list', { name: 'My devices' });
  const rows = () => within(list).getAllByRole('listitem');
  expect(rows()[0]).toHaveTextContent('Chrome on WindowsThis device');
  expect(within(rows()[0] as HTMLElement).queryByRole('button')).toBeNull();
  await userEvent.click(within(list).getByRole('button', { name: /^Sign out Safari on iPhone, last used/ }));
  await waitFor(() => expect(rows()).toHaveLength(3));
  expect(remove).toHaveBeenLastCalledWith('/organization/auth/sessions/d2');
  await userEvent.click(screen.getByRole('button', { name: 'Sign Out All Others' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Sign Out Others' }));
  await waitFor(() => expect(rows()).toHaveLength(1));
  expect(remove).toHaveBeenLastCalledWith('/organization/auth/sessions');
  expect(screen.queryByRole('button', { name: 'Sign Out All Others' })).toBeNull();
});

it('shows the first five devices until all are asked for', async () => {
  devices = [device('d1', WINDOWS, true), ...Array.from({ length: 7 }, (_, i) => device(`x${i}`, PHONE))];
  open();
  const list = await screen.findByRole('list', { name: 'My devices' });
  expect(within(list).getAllByRole('listitem')).toHaveLength(5);
  await userEvent.click(screen.getByRole('button', { name: 'Show all 8 devices' }));
  expect(within(list).getAllByRole('listitem')).toHaveLength(8);
});

it('names a device in plain words', () => {
  expect(deviceName('Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36')).toBe('Samsung Internet on Android');
  expect(deviceName(`${WINDOWS} Edg/140.0.0.0`)).toBe('Edge on Windows');
  expect(deviceName('Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:130.0) Gecko/20100101 Firefox/130.0')).toBe('Firefox on Mac');
  expect(deviceName('curl/8.0')).toBe('Unknown device');
});
