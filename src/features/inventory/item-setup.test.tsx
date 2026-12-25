import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { ROUTES } from '@/config/routes';
import { ApiError } from '@/services/api-error';
import { ItemSetupPage } from './pages/ItemSetupPage';
import { itemsService, type ItemOptions, type ItemSetup } from './services/items.service';

const setup: ItemSetup = {
  categories: [{ id: 'c1', name: 'Snacks', items: 4 }, { id: 'c2', name: 'Drinks', items: 0 }], brands: [], manufacturers: [],
  units: [{ id: 'u1', name: 'Kilogram', decimals: 3, items: 2 }, { id: 'u2', name: 'Box', decimals: 0, items: 0 }],
};
beforeEach(() => void vi.spyOn(itemsService, 'setup').mockResolvedValue(setup));

function start(path = '/inventory/setup') {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ConfirmProvider>
        <MemoryRouter initialEntries={[path]}><Routes>{[ROUTES.itemSetup, ROUTES.itemSetupList].map((route) => <Route key={route} path={route} element={<ItemSetupPage />} />)}</Routes></MemoryRouter>
      </ConfirmProvider>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it('renames a category, and deletes only one that no item uses', async () => {
  const rename = vi.spyOn(itemsService, 'renameName').mockResolvedValue(setup);
  const remove = vi.spyOn(itemsService, 'removeName').mockResolvedValue({} as ItemOptions);
  const user = start();
  await user.click(await screen.findByRole('button', { name: 'Snacks' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Edit Category' }));
  const name = dialog.getByRole('textbox', { name: /^Name/ });
  await user.clear(name);
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('Enter a name')).toBeVisible();
  await user.type(name, ' Savouries ');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(rename).toHaveBeenCalledWith('categories', 'c1', 'Savouries'));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  await user.click(screen.getByRole('button', { name: /Snacks/, expanded: false }));
  expect(screen.getAllByRole('menuitem').map((entry) => entry.textContent)).toEqual(['Edit']);
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: /Drinks/, expanded: false }));
  await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
  await user.click(await screen.findByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(remove).toHaveBeenCalledWith('categories', 'c2'));
});

it('adds a unit, and shows the answer of the server below its field', async () => {
  const add = vi.spyOn(itemsService, 'addUnit').mockResolvedValue(setup);
  const change = vi.spyOn(itemsService, 'changeUnit').mockRejectedValue(new ApiError('Check the marked fields.', { kind: 'http', status: 400, fieldErrors: { decimals: 'Some stock has parts' } }));
  const user = start('/inventory/setup/units');
  await user.click(await screen.findByRole('button', { name: 'New Unit' }));
  let dialog = within(await screen.findByRole('dialog', { name: 'New Unit' }));
  await user.type(dialog.getByRole('textbox', { name: /^Name/ }), 'Metre');
  await user.click(dialog.getByRole('radio', { name: /Parts too/ }));
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(add).toHaveBeenCalledWith({ name: 'Metre', decimals: 3 }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  await user.click(screen.getByRole('button', { name: 'Kilogram' }));
  dialog = within(await screen.findByRole('dialog', { name: 'Edit Unit' }));
  await user.click(dialog.getByRole('radio', { name: /Whole numbers only/ }));
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('Some stock has parts')).toBeVisible();
  expect(change).toHaveBeenCalledWith('u1', { name: 'Kilogram', decimals: 0 });
});

it('switches between the lists and explains an empty one', async () => {
  const user = start('/inventory/setup/colours');
  expect(await screen.findByRole('heading', { name: 'Categories' })).toBeInTheDocument();
  await user.click(screen.getByRole('link', { name: 'Brands' }));
  expect(await screen.findByText('No brands yet')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Brands' })).toHaveAttribute('aria-current', 'page');
});
