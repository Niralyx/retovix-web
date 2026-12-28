import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import type { GstSettings, TaxRates } from '@/features/taxes/services/taxes.service';
import { ROUTES } from '@/config/routes';
import { taxesService } from '@/features/taxes/services/taxes.service';
import { ApiError } from '@/services/api-error';
import { CASHIER, openShop } from '@/test/open-shop';
import { ItemForm, type ItemFormProps } from './components/ItemForm';
import { newItem } from './data/options';
import { ItemFormPage } from './pages/ItemFormPage';
import { ItemsPage } from './pages/ItemsPage';
import { itemsService, type Item, type ItemOptions, type ItemRow } from './services/items.service';
import { toItemRequest, toItemValues } from './utils/item-request';
import { repeatedSku, variantNames } from './utils/variants';

vi.setConfig({ testTimeout: 30_000 });
beforeEach(() => openShop());

const taxes: TaxRates = { pricesIncludeTax: true, rates: [{ id: 'r5', name: 'GST 5%', ratePercent: 5, active: true, isDefault: true }] };

const options: ItemOptions = { categories: [{ id: 'c1', name: 'Snacks' }], brands: [], manufacturers: [], units: [{ code: 'piece', name: 'Piece' }, { code: 'kg', name: 'Kilogram' }] };

/** Keeps the lists like the page does. */
function Shop(props: Pick<ItemFormProps, 'taxes' | 'onSave' | 'onClose'>) {
  const [lists, setLists] = useState(options);
  return (
    <ItemForm
      {...props} title="New Item" initial={newItem(props.taxes?.rates[0]?.id ?? null)} currency="INR" options={lists}
      onAddName={(list, name) => Promise.resolve(setLists({ ...lists, [list]: [...lists[list], { id: name, name }] }))}
      onRemoveName={(_, id) => Promise.reject(new ApiError(`${id} is used`, { kind: 'http' }))}
    />
  );
}

function start(shopTaxes: TaxRates | null = null) {
  const onSave = vi.fn();
  const onClose = vi.fn();
  render(<ConfirmProvider><Shop taxes={shopTaxes} onSave={onSave} onClose={onClose} /></ConfirmProvider>);
  return { user: userEvent.setup(), onSave, onClose };
}
const choose = async (user: ReturnType<typeof userEvent.setup>, field: RegExp, option: string) => {
  await user.click(screen.getByRole('combobox', { name: field }));
  await user.click(await screen.findByRole('option', { name: option }));
};

it('says what is missing, then gives the filled in item', async () => {
  const { user, onSave } = start(taxes);
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByText('Enter the item name');
  for (const text of ['Select a unit', 'Enter the selling price', 'Enter the cost price']) expect(screen.getByText(text)).toBeVisible();
  await user.type(screen.getByRole('textbox', { name: /^Name/ }), 'Rice');
  await choose(user, /^Unit/, 'Kilogram (kg)');
  await user.type(screen.getByRole('spinbutton', { name: /Selling Price/ }), '60');
  await user.type(screen.getByRole('spinbutton', { name: /MRP/ }), '55');
  await user.type(screen.getByRole('spinbutton', { name: /Cost Price/ }), '40');
  await user.click(screen.getByRole('button', { name: /^Accounts and notes/ }));
  await choose(user, /Inventory Account/, 'Finished Goods');
  // Rare fields are folded away.
  expect(screen.queryByRole('textbox', { name: 'Width' })).toBeNull();
  await user.click(screen.getByRole('button', { name: /^Returns, size and weight/ }));
  await user.type(screen.getByRole('textbox', { name: 'Width' }), '2.5');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('The selling price cannot be higher than the MRP')).toBeVisible();
  expect(onSave).not.toHaveBeenCalled();
  await user.clear(screen.getByRole('spinbutton', { name: /MRP/ }));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(onSave).toHaveBeenCalled());
  expect(onSave.mock.calls[0]?.[0]).toMatchObject({ name: 'Rice', unit: 'kg', sellingPrice: 60, mrp: null, taxRateId: 'r5', inventoryAccount: 'Finished Goods', dimensions: { values: [null, 2.5, null], unit: 'cm' } });
});

it('opens the list of categories from the dropdown, also with the keyboard', async () => {
  const { user, onSave } = start();
  await user.click(screen.getByRole('combobox', { name: 'Category' }));
  const search = await screen.findByRole('combobox', { name: 'Search' });
  await user.type(search, 'xyz');
  expect(await screen.findByText('No results found')).toBeVisible();
  await user.tab();
  expect(screen.getByRole('button', { name: 'Manage Categories' })).toHaveFocus();
  await user.keyboard('{Enter}');
  const dialog = within(await screen.findByRole('dialog', { name: 'Manage Categories' }));
  expect(dialog.getByText('Snacks')).toBeVisible();
  await user.type(dialog.getByRole('textbox', { name: 'New category' }), 'snacks{Enter}');
  expect(await dialog.findByText('This category is already in the list')).toBeVisible();
  await user.clear(dialog.getByRole('textbox', { name: 'New category' }));
  await user.type(dialog.getByRole('textbox', { name: 'New category' }), 'Drinks{Enter}');
  await user.click(await dialog.findByRole('button', { name: 'Delete Snacks' }));
  expect(await dialog.findByText('c1 is used')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Done' }));
  expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Drinks');
  expect(onSave).not.toHaveBeenCalled();
  expect(screen.queryByText('Enter the item name')).toBeNull();
});

it('hides stock for a service and tax for a shop without GST', async () => {
  const { user } = start();
  expect(screen.queryByRole('combobox', { name: /^Tax/ })).toBeNull();
  expect(screen.getByText('Returns, size and weight')).toBeVisible();
  await user.click(screen.getByRole('radio', { name: 'Service' }));
  for (const text of ['Returns, size and weight', 'Count the stock of this item', 'Brand']) expect(screen.queryByText(text)).toBeNull();
});

it('makes a row for every variant', async () => {
  const { user } = start();
  await user.click(screen.getByRole('radio', { name: 'Contains Variants' }));
  await user.type(screen.getByRole('textbox', { name: /^Options/ }), 'S{Enter}M{Enter}');
  expect(await screen.findByRole('rowheader', { name: 'S' })).toBeVisible();
  await user.type(screen.getByLabelText('SKU of S'), 'a1');
  await user.type(screen.getByLabelText('SKU of M'), 'A1');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Two variants have the SKU A1')).toBeVisible();
});

it('adds product numbers and pictures, and refuses wrong ones', async () => {
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
  const { user } = start();
  await user.click(screen.getByRole('button', { name: 'Add Identifier' }));
  await user.click(await screen.findByRole('menuitem', { name: 'EAN' }));
  await user.type(screen.getByRole('textbox', { name: 'EAN' }), '123');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('An EAN has 8 or 13 digits')).toBeVisible();
  const big = new File(['x'], 'big.png', { type: 'image/png' });
  Object.defineProperty(big, 'size', { value: 6 * 1024 * 1024 });
  await user.upload(screen.getByLabelText('Upload Front Image'), big);
  expect(await screen.findByText(/big\.png/)).toBeVisible();
  await user.upload(screen.getByLabelText('Upload Front Image'), new File(['x'], 'ok.png', { type: 'image/png' }));
  await user.click(await screen.findByRole('button', { name: 'Remove front image' }));
  expect(screen.getByLabelText('Upload Front Image')).toBeInTheDocument();
});

it('asks before it throws the entries away', async () => {
  const { user, onClose } = start();
  await user.type(screen.getByRole('textbox', { name: /^Name/ }), 'Rice');
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(onClose).not.toHaveBeenCalled();
  await user.click(await screen.findByRole('button', { name: 'Leave' }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
});

it('combines options and finds a repeated SKU', () => {
  expect(variantNames([{ name: 'Colour', options: ['Red', 'Blue'] }, { name: 'x', options: [] }, { name: 'Size', options: ['S', 'M'] }])).toEqual(['Red / S', 'Red / M', 'Blue / S', 'Blue / M']);
  expect(variantNames([])).toEqual([]);
  expect(repeatedSku(['a', 'b'], { a: { sku: '', sellingPrice: null, costPrice: null }, b: { sku: '', sellingPrice: null, costPrice: null } })).toBeUndefined();
});

it('sends only what the form shows', () => {
  const images = { front: null, rear: null, others: [] };
  const values = { ...newItem(null), name: 'Shirt', unit: 'piece', sellingPrice: 10, mrp: 12, costPrice: 5, structure: 'variants' as const, attributes: [{ name: ' Size ', options: ['S', 'M'] }], variants: { S: { sku: 'A', sellingPrice: 9, costPrice: null }, Old: { sku: 'B', sellingPrice: 1, costPrice: null } } };
  expect(toItemRequest(values, images)).toMatchObject({
    attributes: [{ name: 'Size', options: ['S', 'M'] }], taxRateId: null, returnable: true,
    variants: [{ options: ['S'], sku: 'A', sellingPrice: 9, costPrice: null }, { options: ['M'], sku: '', sellingPrice: null, costPrice: null }],
  });
  expect(toItemRequest({ ...values, structure: 'single', forSale: false }, images)).toMatchObject({ attributes: [], variants: [], sellingPrice: null, mrp: null, costPrice: 5 });
});

const row = (changes: Partial<ItemRow>): ItemRow => ({ id: 'i1', name: 'Rice', kind: 'goods', active: true, sku: 'R-1', variantsCount: 0, category: 'Food', unit: 'Piece', sellingPrice: 120.5, costPrice: null, onHand: 4, reorderPoint: null, lowVariants: 0, thumbnail: null, ...changes });
function showItems(address = '/') {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ConfirmProvider><MemoryRouter initialEntries={[address]}><ItemsPage /></MemoryRouter></ConfirmProvider></QueryClientProvider>);
  return userEvent.setup();
}

it('lists items, searches, turns the page and changes an item', async () => {
  const list = vi.spyOn(itemsService, 'list').mockImplementation(({ page }) => Promise.resolve({ items: [row({}), row({ id: 'i2', name: 'Shirt', sku: '', variantsCount: 3, sellingPrice: 99 })], total: 30, page, pageSize: 25 }));
  const setActive = vi.spyOn(itemsService, 'setActive').mockResolvedValue({ id: 'i1', name: 'Rice' });
  const user = showItems();
  expect(await screen.findByText('₹120.50')).toBeVisible();
  expect(screen.getByText('from ₹99.00')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Next page' }));
  await waitFor(() => expect(list).toHaveBeenLastCalledWith({ search: '', status: 'active', page: 2 }, expect.anything()));
  // A new search starts on the first page.
  await user.type(screen.getByRole('searchbox', { name: 'Search items' }), 'ri');
  await waitFor(() => expect(list).toHaveBeenLastCalledWith({ search: 'ri', status: 'active', page: 1 }, expect.anything()));
  await user.click(screen.getByRole('button', { name: /Rice/ }));
  await user.click(await screen.findByRole('menuitem', { name: 'Mark as inactive' }));
  await waitFor(() => expect(setActive).toHaveBeenCalledWith('i1', false));
});

it('marks low items and lists only them', async () => {
  const list = vi.spyOn(itemsService, 'list').mockResolvedValue({ items: [row({ reorderPoint: 5, lowVariants: 1 }), row({ id: 'i2', name: 'Shirt', variantsCount: 3, reorderPoint: 2, lowVariants: 2 }), row({ id: 'i3', name: 'Oil' })], total: 3, page: 1, pageSize: 25 });
  const user = showItems();
  expect(await screen.findByText('Low stock')).toBeVisible();
  expect(screen.getByText('2 of 3 low')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Show: Active Items' }));
  await user.click(await screen.findByRole('menuitem', { name: 'Low Stock' }));
  await waitFor(() => expect(list).toHaveBeenLastCalledWith({ search: '', status: 'low', page: 1 }, expect.anything()));
});

it('shows a cashier the prices, but no costs and nothing to change', async () => {
  openShop(CASHIER);
  vi.spyOn(itemsService, 'list').mockResolvedValue({ items: [row({})], total: 1, page: 1, pageSize: 25 });
  const user = showItems();
  expect(await screen.findByText('₹120.50')).toBeVisible();
  expect(screen.queryByRole('columnheader', { name: 'Cost price' })).toBeNull();
  for (const name of ['New Item', 'More', /Rice/]) expect(screen.queryByRole('button', { name })).toBeNull();
  vi.spyOn(itemsService, 'get').mockResolvedValue({ ...saved, name: 'Rice', attributes: [], variants: [], images: { front: null, rear: null, others: [] }, costPrice: null, sellingPrice: 120.5 });
  await user.click(screen.getByRole('link', { name: 'Rice' }));
  const details = within(await screen.findByRole('region', { name: 'Details of the item' }));
  expect(await details.findByRole('heading', { name: 'Rice' })).toBeVisible();
  expect(details.queryByRole('button', { name: 'Edit' })).toBeNull();
});

it('offers to add or import when there are no items', async () => {
  vi.spyOn(itemsService, 'list').mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
  showItems();
  expect(await screen.findByText('No items yet')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Import Items' })).toBeVisible();
});

const saved: Item = {
  ...toItemRequest({ ...newItem('old'), name: 'Shirt', unit: 'piece', sellingPrice: 10, costPrice: 5, inventoryAccount: 'Inventory Asset', structure: 'variants', attributes: [{ name: 'Size', options: ['S', 'M'] }], variants: { S: { sku: 'A', sellingPrice: 9, costPrice: null } } }, { front: 'p1', rear: null, others: ['p2'] }),
  id: 'i1', active: true,
};

it('opens an item beside the list and closes it again', async () => {
  vi.spyOn(itemsService, 'list').mockResolvedValue({ items: [row({ name: 'Shirt', onHand: 7 })], total: 1, page: 1, pageSize: 25 });
  vi.spyOn(itemsService, 'get').mockResolvedValue(saved);
  vi.spyOn(itemsService, 'image').mockImplementation((id) => Promise.resolve({ id, url: 'data:image/png;base64,AA==' }));
  const user = showItems('/?item=i1');
  const details = within(await screen.findByRole('region', { name: 'Details of the item' }));
  expect(await details.findByText('Variants by Size')).toBeVisible();
  // S has its own price, M the one of the item.
  for (const text of ['₹9.00', '₹10.00', '7']) expect(details.getByText(text)).toBeVisible();
  expect(screen.getByRole('link', { name: 'Shirt', current: true })).toBeVisible();
  expect(details.getByRole('button', { name: 'Stock History' })).toBeVisible();
  await user.click(details.getByRole('button', { name: 'Close the item' }));
  expect(screen.queryByRole('region', { name: 'Details of the item' })).toBeNull();
});

it('gives an unchanged item back exactly as it was', () => {
  const again = (item: Item) => toItemRequest(toItemValues(item), item.images);
  const { id: _id, active: _active, ...request } = saved;
  expect(again(saved)).toEqual(request);
  const single = { ...saved, attributes: [], variants: [], sku: 'X', identifiers: { ean: '12345678', upc: '', isbn: '', mpn: '' }, returnable: false, size: { length: 1, width: 2, height: 3, unit: 'in', weight: 4, weightUnit: 'g' } };
  expect(again(single)).toMatchObject({ sku: 'X', identifiers: single.identifiers, attributes: [], variants: [], returnable: false, size: single.size });
});

it('changes a saved item, keeps its pictures and goes back to the same list', async () => {
  vi.spyOn(taxesService, 'gst').mockResolvedValue({ registered: true } as GstSettings);
  vi.spyOn(taxesService, 'rates').mockResolvedValue({ pricesIncludeTax: true, rates: [...taxes.rates, { id: 'old', name: 'Old tax', ratePercent: 12, active: false, isDefault: false }] });
  vi.spyOn(itemsService, 'options').mockResolvedValue(options);
  vi.spyOn(itemsService, 'get').mockResolvedValue(saved);
  vi.spyOn(itemsService, 'image').mockImplementation((id) => Promise.resolve({ id, url: 'data:image/png;base64,AA==' }));
  const update = vi.spyOn(itemsService, 'update').mockRejectedValueOnce(new ApiError('Check the fields', { kind: 'http', fieldErrors: { images: 'A picture is no longer there' } })).mockResolvedValue(saved);
  const Place = () => <p>{`List ${useLocation().search}`}</p>;
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ConfirmProvider>
        <MemoryRouter initialEntries={[{ pathname: '/inventory/items/i1/edit', state: { list: '?search=sh&page=2' } }]}>
          <Routes><Route path={ROUTES.editItem} element={<ItemFormPage />} /><Route path={ROUTES.items} element={<Place />} /></Routes>
        </MemoryRouter>
      </ConfirmProvider>
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  expect(await screen.findByRole('heading', { name: 'Edit Item' })).toBeVisible();
  expect(screen.getByLabelText('SKU of S')).toHaveValue('A');
  // An inactive tax that the item already has.
  expect(screen.getByRole('combobox', { name: /^Tax/ })).toHaveTextContent('Old tax');
  expect(await screen.findByRole('img', { name: 'Front image' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Remove front image' }));
  const name = screen.getAllByRole('textbox', { name: /^Name/ })[0] as HTMLElement;
  await user.clear(name);
  await user.type(name, 'Blue Shirt');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('A picture is no longer there')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('List ?search=sh&page=2')).toBeVisible();
  const { id: _id, active: _active, ...request } = saved;
  expect(update).toHaveBeenLastCalledWith('i1', { ...request, name: 'Blue Shirt', images: { front: null, rear: null, others: ['p2'] } });
});
