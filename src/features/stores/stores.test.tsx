import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { ROUTES } from '@/config/routes';
import { ApiError } from '@/services/api-error';
import { StoreFormPage } from './pages/StoreFormPage';
import { StoresPage } from './pages/StoresPage';
import { storesService, type Store, type StorePrice, type Stores } from './services/stores.service';

vi.setConfig({ testTimeout: 30_000 });
const store = (changes: Partial<Store> = {}): Store => ({
  id: 's1', name: 'Main Branch', code: 'MAIN', phone: '+919840112233', street: '42 Anna Salai', line2: '', city: 'Chennai', state: 'Tamil Nadu', postalCode: '600002', taxNumber: '33AABCS1429B1ZS',
  openTime: '09:00', closeTime: '21:00', workingDays: ['mon'], active: true, itemsInStock: 0, wrongGstin: false, ...changes,
});
const price: StorePrice = { maxStores: 5, planName: 'Professional', billing: 'monthly', status: 'active', trialEndsAt: null, currency: 'INR', nowMinor: 159_900, oneMoreMinor: 319_800, oneLessMinor: 0 };
const answer = (stores: Store[], changes: Partial<StorePrice> = {}): Stores => ({ stores, country: 'IN', taxNumber: '33AABCS1429B1ZS', price: { ...price, ...changes } });
const list = vi.spyOn(storesService, 'list');
const add = vi.spyOn(storesService, 'add');
beforeEach(() => {
  list.mockReset().mockResolvedValue(answer([store()]));
  add.mockReset().mockResolvedValue(answer([store(), store({ id: 's2', name: 'Anna Nagar' })]));
});

function start(path: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ConfirmProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes><Route path={ROUTES.stores} element={<StoresPage />} /><Route path={ROUTES.newStore} element={<StoreFormPage />} /><Route path={ROUTES.store} element={<StoreFormPage />} /></Routes>
        </MemoryRouter>
      </ConfirmProvider>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it('adds a store only after the new price was accepted', async () => {
  const user = start(ROUTES.newStore);
  await user.type(await screen.findByRole('textbox', { name: /Store Name/ }), 'Anna Nagar');
  expect(screen.getByRole('textbox', { name: /Store Code/ })).toHaveValue('S2');
  expect(screen.getByText('+ ₹1,599')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Add Store' }));
  let dialog = within(await screen.findByRole('alertdialog', { name: 'Add Anna Nagar?' }));
  expect(dialog.getByText(/It will be ₹3,198 \+ tax per month, now it is ₹1,599/)).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Cancel' }));
  expect(add).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Add Store' }));
  dialog = within(await screen.findByRole('alertdialog', { name: 'Add Anna Nagar?' }));
  await user.click(dialog.getByRole('button', { name: 'Add Store' }));
  await waitFor(() => expect(add).toHaveBeenCalledWith(expect.objectContaining({ name: 'Anna Nagar', code: 'S2', state: 'Tamil Nadu', taxNumber: '', openTime: '09:00' }), 319_800));
  expect(await screen.findByRole('link', { name: 'Anna Nagar' })).toBeVisible();
});

it('shows the answer of the server below the field, and asks nothing on a free plan', async () => {
  list.mockResolvedValue(answer([store()], { planName: 'Free', nowMinor: 0, oneMoreMinor: 0 }));
  add.mockRejectedValue(new ApiError('Check the marked fields.', { kind: 'http', status: 400, fieldErrors: { taxNumber: 'Enter the GSTIN for Kerala' } }));
  const user = start(ROUTES.newStore);
  await user.type(await screen.findByRole('textbox', { name: /Store Name/ }), 'Kochi');
  await user.click(screen.getByRole('button', { name: 'Add Store' }));
  expect(await screen.findByText('Enter the GSTIN for Kerala')).toBeVisible();
  expect(screen.queryByRole('alertdialog')).toBeNull();
});

it('adds nothing after the trial', async () => {
  list.mockResolvedValue(answer([store()], { status: 'trial_ended' }));
  start(ROUTES.newStore);
  expect(await screen.findByText(/Your free trial has ended/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Add Store' })).toBeDisabled();
});

it('keeps the place of the only store in the business profile', async () => {
  start('/settings/stores/s1');
  expect(await screen.findByRole('link', { name: 'Business Profile' })).toHaveAttribute('href', ROUTES.businessProfile);
  expect(screen.queryByRole('textbox', { name: /Address Line 1/ })).toBeNull();
});

it('closes a store, opens one again, and never offers to close the last', async () => {
  const two = [store(), store({ id: 's2', name: 'Anna Nagar', code: 'S2', itemsInStock: 3 })];
  list.mockResolvedValue(answer(two, { nowMinor: 319_800, oneMoreMinor: 479_700, oneLessMinor: 159_900 }));
  const close = vi.spyOn(storesService, 'close').mockRejectedValueOnce(new ApiError('A register of this store is still open.', { kind: 'http', status: 409 }))
    .mockResolvedValue(answer([two[0]!, { ...two[1]!, active: false }]));
  const open = vi.spyOn(storesService, 'open').mockResolvedValue(answer(two));
  const user = start(ROUTES.stores);
  const menu = async (name: RegExp) => user.click(await screen.findByRole('button', { name }));
  await menu(/Anna Nagar/);
  await user.click(screen.getByRole('menuitem', { name: 'Close store' }));
  const dialog = within(await screen.findByRole('alertdialog', { name: 'Close Anna Nagar?' }));
  expect(dialog.getByText(/3 items still have stock there\. Your plan will be ₹1,599/)).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Close Store' }));
  expect(await dialog.findByText('A register of this store is still open.')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Close Store' }));
  await waitFor(() => expect(close).toHaveBeenCalledTimes(2));
  expect(await screen.findByText('Closed')).toBeVisible();
  await menu(/Main Branch/);
  expect(screen.queryByRole('menuitem', { name: 'Close store' })).toBeNull();
  await user.keyboard('{Escape}');
  await menu(/Anna Nagar/);
  await user.click(screen.getByRole('menuitem', { name: 'Open again' }));
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Open Store' }));
  await waitFor(() => expect(open).toHaveBeenCalledWith('s2', 319_800));
});
