import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { organizationService } from '@/features/organization/services/organization.service';
import { ApiError } from '@/services/api-error';
import { TaxesLayout } from './components/TaxesLayout';
import { GstSettingsPage } from './pages/GstSettingsPage';
import { TaxRateFormPage } from './pages/TaxRateFormPage';
import { TaxRatesPage } from './pages/TaxRatesPage';
import { taxesService, type GstSettings, type TaxRates } from './services/taxes.service';

const taxes: TaxRates = {
  pricesIncludeTax: true,
  rates: [
    { id: 'r5', name: 'GST 5%', ratePercent: 5, active: true, isDefault: true },
    { id: 'r18', name: 'GST 18%', ratePercent: 18, active: true, isDefault: false },
    { id: 'r12', name: 'Old 12%', ratePercent: 12, active: false, isDefault: false },
  ],
};
const gst: GstSettings = { registered: false, registrationType: 'regular', gstin: '', legalName: '', tradeName: '', registeredOn: null };

beforeEach(() => {
  vi.spyOn(taxesService, 'rates').mockResolvedValue(taxes);
  vi.spyOn(taxesService, 'gst').mockResolvedValue(gst);
  vi.spyOn(organizationService, 'list').mockResolvedValue([]);
});
afterEach(() => vi.restoreAllMocks());

function start(path: string) {
  const router = createMemoryRouter([{
    path: '/settings/taxes', element: <TaxesLayout />,
    children: [
      { path: 'rates', element: <TaxRatesPage /> }, { path: 'rates/new', element: <TaxRateFormPage /> },
      { path: 'rates/:taxRateId', element: <TaxRateFormPage /> }, { path: 'gst', element: <GstSettingsPage /> },
    ],
  }], { initialEntries: [`/settings/taxes/${path}`] });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ConfirmProvider><RouterProvider router={router} /></ConfirmProvider>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), at: () => router.state.location.pathname + router.state.location.search };
}

it('lists active taxes, filters, and protects the default one', async () => {
  const { user, at } = start('rates');
  expect(await screen.findByRole('link', { name: 'GST 5%' })).toBeVisible();
  expect(screen.queryByText('Old 12%')).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Actions for GST 5%' }));
  expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeVisible();
  expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBeNull();
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Show: Active taxes' }));
  await user.click(await screen.findByRole('menuitem', { name: 'Inactive taxes' }));
  expect(await screen.findByText('Old 12%')).toBeVisible();
  expect(at()).toContain('show=inactive');
});

it('deletes a tax after a question', async () => {
  const remove = vi.spyOn(taxesService, 'remove').mockResolvedValue({ ...taxes, rates: taxes.rates.slice(0, 1) });
  const { user } = start('rates');
  await user.click(await screen.findByRole('button', { name: 'Actions for GST 18%' }));
  await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
  expect(remove).not.toHaveBeenCalled();
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(screen.queryByRole('link', { name: 'GST 18%' })).toBeNull());
  expect(remove).toHaveBeenCalledWith('r18');
});

it('chooses the default tax from the link of the checklist', async () => {
  const saveDefault = vi.spyOn(taxesService, 'saveDefault').mockResolvedValue(taxes);
  const { user, at } = start('rates?default=1');
  const dialog = within(await screen.findByRole('dialog'));
  await user.click(dialog.getByRole('switch', { name: 'Selling prices include tax' }));
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(at()).toBe('/settings/taxes/rates'));
  expect(saveDefault).toHaveBeenCalledWith({ taxRateId: 'r5', pricesIncludeTax: false });
});

it('adds a tax, and shows what is missing or already used', async () => {
  const add = vi.spyOn(taxesService, 'add').mockRejectedValueOnce(
    new ApiError('Check the marked fields.', { kind: 'http', status: 400, fieldErrors: { name: 'Another tax has this name' } })).mockResolvedValue(taxes);
  const { user, at } = start('rates/new');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Enter the tax name')).toBeVisible();
  expect(screen.getByText('Enter the rate')).toBeVisible();
  await user.type(screen.getByLabelText(/Tax Name/), 'Gold');
  await user.type(screen.getByLabelText(/Rate/), '3');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Another tax has this name')).toBeVisible();
  await user.type(screen.getByLabelText(/Tax Name/), ' 3%');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(at()).toBe('/settings/taxes/rates'));
  expect(add).toHaveBeenLastCalledWith({ name: 'Gold 3%', ratePercent: 3 });
});

it('changes a tax', async () => {
  const change = vi.spyOn(taxesService, 'change').mockResolvedValue(taxes);
  const { user } = start('rates/r18');
  const name = await screen.findByLabelText(/Tax Name/);
  expect(name).toHaveValue('GST 18%');
  await user.type(name, ' new');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(change).toHaveBeenCalledWith('r18', { name: 'GST 18% new', ratePercent: 18 }));
});

it('asks for the GSTIN only from a registered business', async () => {
  const saveGst = vi.spyOn(taxesService, 'saveGst').mockImplementation((input) => Promise.resolve(input));
  const { user } = start('gst');
  const registered = await screen.findByRole('switch', { name: 'Is your business registered for GST?' });
  expect(screen.queryByLabelText(/GSTIN/)).toBeNull();
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(saveGst).toHaveBeenCalledWith(gst));

  await user.click(registered);
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Enter your GSTIN')).toBeVisible();
  await user.type(screen.getByLabelText(/GSTIN/), '33aabcs1429b1zs');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(saveGst).toHaveBeenLastCalledWith({ ...gst, registered: true, gstin: '33AABCS1429B1ZS' }));
  await user.click(registered);
  expect(await screen.findByText(/the GSTIN is removed/)).toBeVisible();
});
