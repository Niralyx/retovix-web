import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import '@/components/ui/fields/location/PhoneControl';
import { ApiError } from '@/services/api-error';
import { session } from '@/services/session';
import { BusinessProfilePage } from './pages/BusinessProfilePage';
import { organizationService } from './services/organization.service';
import type { BusinessProfile } from './types/organization.types';
import { formatPattern } from './utils/date-format';

const profile: BusinessProfile = {
  tenantId: 't1', orgId: '60148273915', vertical: 'retail', businessType: 'grocery', businessName: 'Siva Mart', phone: '+919840112233', email: 'a@siva.in',
  website: '', logo: null, country: 'IN', state: 'Tamil Nadu', gstin: '', street: '', line2: '', city: '', postalCode: '', language: 'en',
  dateFormat: 'dd MMM yyyy', timezone: 'Asia/Kolkata', currency: 'INR', fiscalYearStartMonth: 4,
};

beforeEach(() => {
  session.setBusiness({ id: 't1', slug: 'siva-mart' });
  vi.spyOn(organizationService, 'profile').mockResolvedValue(profile);
  vi.spyOn(organizationService, 'list').mockResolvedValue([]);
});
afterEach(() => {
  session.end();
  vi.restoreAllMocks();
});

async function start() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><BusinessProfilePage /></MemoryRouter>
    </QueryClientProvider>,
  );
  await screen.findByLabelText(/Business Name/);
  return userEvent.setup({ applyAccept: false });
}
const save = () => screen.getByRole('button', { name: 'Save' });

it('shows the saved profile, and saves only what this form changes', async () => {
  const saveProfile = vi.spyOn(organizationService, 'saveProfile').mockResolvedValue({ ...profile, website: 'https://siva.in' });
  const user = await start();
  expect(screen.getByLabelText('Email')).toBeDisabled();
  expect(screen.getByLabelText(/Business Location/)).toBeDisabled();
  expect(screen.getByLabelText('Base Currency')).toBeDisabled();
  expect(screen.getByLabelText('Time Zone')).toBeDisabled();
  await user.type(screen.getByLabelText('Website'), 'siva.in');
  await user.type(screen.getByLabelText('ZIP/Postal Code'), '600002');
  await user.click(save());
  await waitFor(() => expect(saveProfile).toHaveBeenCalledOnce());
  expect(saveProfile).toHaveBeenCalledWith('t1', {
    businessName: 'Siva Mart', businessType: 'grocery', phone: '+919840112233', website: 'https://siva.in', street: '', line2: '', city: '', state: 'Tamil Nadu',
    postalCode: '600002', fiscalYearStartMonth: 4, language: 'en', dateFormat: 'dd MMM yyyy',
  });
  await waitFor(() => expect(screen.getByLabelText('Website')).toHaveValue('https://siva.in'));
});

it('marks wrong fields before sending, and errors of the server after it', async () => {
  const saveProfile = vi.spyOn(organizationService, 'saveProfile')
    .mockRejectedValue(new ApiError('Check the marked fields.', { kind: 'http', status: 400, fieldErrors: { website: 'Enter a valid website address' } }));
  const user = await start();
  await user.clear(screen.getByLabelText(/Business Name/));
  await user.type(screen.getByLabelText('ZIP/Postal Code'), '12');
  await user.click(save());
  expect(await screen.findByText('Enter your business name')).toBeVisible();
  expect(screen.getByText('Enter a 6 digit PIN code')).toBeVisible();
  expect(saveProfile).not.toHaveBeenCalled();

  await user.type(screen.getByLabelText(/Business Name/), 'Siva');
  await user.clear(screen.getByLabelText('ZIP/Postal Code'));
  await user.type(screen.getByLabelText('Website'), 'x');
  await user.click(save());
  expect(await screen.findByText('Enter a valid website address')).toBeVisible();
});

it('uploads and removes the logo at once, and refuses other files', async () => {
  const logo = 'data:image/png;base64,AAAA';
  const saveLogo = vi.spyOn(organizationService, 'saveLogo').mockResolvedValue({ ...profile, logo });
  vi.spyOn(organizationService, 'removeLogo').mockResolvedValue(profile);
  const user = await start();
  await user.upload(screen.getByLabelText('Upload your logo'), new File(['<svg/>'], 'a.svg', { type: 'image/svg+xml' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('a.svg');
  expect(saveLogo).not.toHaveBeenCalled();
  await user.upload(screen.getByLabelText('Upload your logo'), new File(['x'], 'a.png', { type: 'image/png' }));
  expect(await screen.findByRole('img', { name: 'Your logo' })).toHaveAttribute('src', logo);
  await user.click(screen.getByRole('button', { name: 'Remove logo' }));
  expect(await screen.findByLabelText('Upload your logo')).toBeInTheDocument();
});

it('changes currency and time zone in a dialog, and leaves the form alone', async () => {
  const saveProfile = vi.spyOn(organizationService, 'saveProfile').mockResolvedValue(profile);
  const user = await start();
  await user.type(screen.getByLabelText('City'), 'Madurai');
  // The top of the bill follows what is typed.
  expect(within(screen.getByRole('complementary', { name: 'Preview' })).getByText('Madurai, Tamil Nadu')).toBeVisible();
  await user.click(screen.getByRole('button', { name: /^Money, dates and language/ }));
  await user.click(screen.getByRole('button', { name: 'Change currency and time zone' }));
  const dialog = within(await screen.findByRole('dialog'));
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(saveProfile.mock.calls).toEqual([['t1', { currency: 'INR', timezone: 'Asia/Kolkata' }]]);
  expect(screen.getByLabelText('City')).toHaveValue('Madurai');
});

it('writes dates in the chosen format', () => {
  expect(['dd MMM yyyy', 'EEE, dd MMM yyyy', 'MM/dd/yyyy', 'yyyy-MM-dd'].map((p) => formatPattern('2026-12-24', p)))
    .toEqual(['24 Dec 2026', 'Thu, 24 Dec 2026', '12/24/2026', '2026-12-24']);
});
