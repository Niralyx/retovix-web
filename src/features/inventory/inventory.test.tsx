import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import type { TaxRates } from '@/features/taxes/services/taxes.service';
import { ItemForm } from './components/ItemForm';
import { repeatedSku, variantNames } from './utils/variants';

vi.setConfig({ testTimeout: 30_000 });

const taxes: TaxRates = { pricesIncludeTax: true, rates: [{ id: 'r5', name: 'GST 5%', ratePercent: 5, active: true, isDefault: true }] };

function start(shopTaxes: TaxRates | null = null) {
  const onSave = vi.fn();
  const onClose = vi.fn();
  render(<ConfirmProvider><ItemForm currency="INR" categories={['Snacks']} taxes={shopTaxes} onSave={onSave} onClose={onClose} /></ConfirmProvider>);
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
  // The placeholder and the error.
  expect(screen.getAllByText('Select an account')).toHaveLength(2);
  await user.type(screen.getByRole('textbox', { name: /^Name/ }), 'Rice');
  await choose(user, /^Unit/, 'Kilogram (kg)');
  await user.type(screen.getByRole('spinbutton', { name: /Selling Price/ }), '60');
  await user.type(screen.getByRole('spinbutton', { name: /MRP/ }), '55');
  await user.type(screen.getByRole('spinbutton', { name: /Cost Price/ }), '40');
  await choose(user, /Inventory Account/, 'Inventory Asset');
  await user.type(screen.getByRole('textbox', { name: 'Width' }), '2.5');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('The selling price cannot be higher than the MRP')).toBeVisible();
  expect(onSave).not.toHaveBeenCalled();
  await user.clear(screen.getByRole('spinbutton', { name: /MRP/ }));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(onSave).toHaveBeenCalled());
  expect(onSave.mock.calls[0]?.[0]).toMatchObject({ name: 'Rice', unit: 'kg', sellingPrice: 60, mrp: null, taxRateId: 'r5', dimensions: { values: [null, 2.5, null], unit: 'cm' } });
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
  await user.click(dialog.getByRole('button', { name: 'Done' }));
  expect(screen.getByRole('combobox', { name: 'Category' })).toHaveTextContent('Drinks');
  expect(onSave).not.toHaveBeenCalled();
  expect(screen.queryByText('Enter the item name')).toBeNull();
});

it('hides stock for a service and tax for a shop without GST', async () => {
  const { user } = start();
  expect(screen.queryByRole('combobox', { name: /^Tax/ })).toBeNull();
  expect(screen.getByText('Fulfilment Details')).toBeVisible();
  await user.click(screen.getByRole('radio', { name: 'Service' }));
  for (const text of ['Fulfilment Details', 'Track Inventory for this item', 'Brand']) expect(screen.queryByText(text)).toBeNull();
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
