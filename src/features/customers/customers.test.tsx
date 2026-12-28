import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { ROUTES } from '@/config/routes';
import { salesService } from '@/features/sales/services/sales.service';
import { CASHIER, openShop } from '@/test/open-shop';
import { checkRows, guessMapping } from '@/features/import/utils/check-rows';
import { customerImport } from './data/customer-import';
import { CustomersPage } from './pages/CustomersPage';
import { customersService, type Customer } from './services/customers.service';

vi.setConfig({ testTimeout: 30_000 });
vi.mock('./services/customers.service');
vi.mock('@/features/sales/services/sales.service');
const service = vi.mocked(customersService);
const sales = vi.mocked(salesService);

const meena: Customer = { id: 'k1', name: 'Meena Stores', phone: '+919840112233', taxNumber: '33AABCM1429B1ZS', address: '12 Bazaar Street', bills: 2, spent: 136.5, lastBillAt: '2026-12-25T06:00:00Z' };
const page = (items: Customer[]) => ({ items, total: items.length, page: 1, pageSize: 25 });

beforeEach(() => {
  vi.resetAllMocks();
  openShop();
  service.list.mockResolvedValue(page([meena]));
  service.get.mockResolvedValue(meena);
  sales.list.mockResolvedValue({ items: [{ id: 's1', number: 'C1/26-27/00001', soldAt: '2026-12-25T06:00:00Z', branch: 'Main', register: 'Counter 1', cashier: 'Asha', customer: 'Meena Stores', itemsCount: 1, methods: ['cash'], total: 91, refunded: 0, cancelled: false }], total: 1, page: 1, pageSize: 25 });
});

function show(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}><ConfirmProvider><MemoryRouter initialEntries={[path]}>
      <Routes><Route path={ROUTES.customers} element={<CustomersPage />} /><Route path={ROUTES.customer} element={<CustomersPage />} /></Routes>
    </MemoryRouter></ConfirmProvider></QueryClientProvider>,
  );
  return userEvent.setup();
}

it('offers the import to who may manage customers', async () => {
  const user = show('/customers');
  await user.click(await screen.findByRole('button', { name: 'More' }));
  expect(await screen.findByRole('menuitem', { name: 'Import Customers' })).toBeVisible();
  expect(screen.getByRole('menuitem', { name: 'Import History' })).toBeVisible();
  cleanup();
  openShop(CASHIER);
  show('/customers');
  expect(await screen.findByRole('button', { name: 'New Customer' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'More' })).toBeNull();
});

it('reads customer files of other programs', () => {
  const headings = ['Name', 'Mobile No', 'GST No', 'Billing Address'];
  const cells = [['Meena', '98401 12233', '33aabcm1429b1zs', 'Bazaar'], ['Arun', 9840112244, '', ''], ['Same', "'+91 98401-12233", '', ''], ['Short', '12', '', ''], ['Tax', '', '33ABC', ''], ['', '9840112255', '', ''], ['Zoya', '+14155552671', '', '']];
  const config = customerImport('IN');
  const rows = checkRows(config, { headings, rows: cells.map((one, i) => ({ row: i + 2, cells: one })) }, guessMapping(config, headings), '.');
  expect(rows[0]?.record).toEqual({ name: 'Meena', phone: '+919840112233', taxNumber: '33AABCM1429B1ZS', address: 'Bazaar' });
  expect(rows[1]?.record).toEqual({ name: 'Arun', phone: '+919840112244' });
  expect(rows.map(({ problems }) => problems[0])).toEqual([undefined, undefined, 'Phone +919840112233 is already in row 2', 'Phone: "12" is not a valid number', 'Enter a valid 15 digit GSTIN number', 'Customer Name is missing', undefined]);
});

it('lists customers, searches and adds one', async () => {
  service.list.mockResolvedValueOnce(page([]));
  service.add.mockResolvedValue(meena);
  const user = show('/customers');
  expect(await screen.findByText('No customers yet')).toBeVisible();
  await user.click(screen.getAllByRole('button', { name: 'New Customer' })[0] as HTMLElement);
  const dialog = within(await screen.findByRole('dialog', { name: 'New Customer' }));
  await user.type(dialog.getByRole('textbox', { name: /^Name/ }), ' Meena Stores ');
  await user.type(dialog.getByRole('textbox', { name: /^GSTIN/ }), '33abc');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('Enter a valid 15 digit GSTIN number')).toBeVisible();
  await user.clear(dialog.getByRole('textbox', { name: /^GSTIN/ }));
  await user.type(dialog.getByRole('textbox', { name: /^GSTIN/ }), '33aabcm1429b1zs');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await screen.findByRole('link', { name: 'Meena Stores' })).toHaveAttribute('href', '/customers/k1');
  expect(service.add).toHaveBeenCalledWith({ name: 'Meena Stores', phone: '', taxNumber: '33AABCM1429B1ZS', address: '' });
  expect(screen.getByRole('cell', { name: '₹136.50' })).toBeVisible();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await user.type(screen.getByRole('searchbox', { name: 'Search customers' }), 'mee');
  await waitFor(() => expect(service.list).toHaveBeenLastCalledWith({ search: 'mee', page: 1 }, expect.anything()));
});

it('shows what a customer bought, and changes and deletes them', async () => {
  service.update.mockResolvedValue({ ...meena, name: 'Meena & Sons' });
  const user = show('/customers/k1');
  expect(await screen.findByRole('link', { name: 'C1/26-27/00001' })).toHaveAttribute('href', '/sales/invoices/s1');
  expect(sales.list).toHaveBeenCalledWith({ customerId: 'k1', search: '', page: 1 }, expect.anything());
  const details = within(screen.getByRole('region', { name: 'Details of the customer' }));
  for (const text of ['33AABCM1429B1ZS', '12 Bazaar Street', '₹136.50']) expect(details.getByText(text)).toBeVisible();
  // The list stays beside it.
  expect(await screen.findByRole('link', { name: 'Meena Stores' })).toHaveAttribute('aria-current', 'true');
  await user.click(screen.getByRole('button', { name: 'Edit' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Edit Customer' }));
  const name = dialog.getByRole('textbox', { name: /^Name/ });
  expect(name).toHaveValue('Meena Stores');
  await user.clear(name);
  await user.type(name, 'Meena & Sons');
  service.get.mockResolvedValue({ ...meena, name: 'Meena & Sons' });
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await screen.findByRole('heading', { name: 'Meena & Sons' })).toBeVisible();
  expect(service.update).toHaveBeenCalledWith('k1', { name: 'Meena & Sons', phone: meena.phone, taxNumber: meena.taxNumber, address: meena.address });
  await user.click(screen.getByRole('button', { name: 'Delete' }));
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
  expect(await screen.findByRole('heading', { name: 'Customers' })).toBeVisible();
  expect(service.remove).toHaveBeenCalledWith('k1');
});

it('a cashier adds customers, but does not change or delete them', async () => {
  openShop(CASHIER);
  show('/customers/k1');
  expect(await screen.findByRole('link', { name: 'C1/26-27/00001' })).toBeVisible();
  for (const name of ['Edit', 'Delete']) expect(screen.queryByRole('button', { name })).toBeNull();
  cleanup();
  show('/customers');
  expect(await screen.findByRole('button', { name: 'New Customer' })).toBeVisible();
});
