import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { toast, Toaster } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import { registersService, type Registers } from '@/features/registers/services/registers.service';
import { ApiError } from '@/services/api-error';
import { CASHIER, openShop } from '@/test/open-shop';
import { BillingPreferencesPage } from './pages/BillingPreferencesPage';
import { customersService, type Customer } from '@/features/customers/services/customers.service';
import { InvoicesPage } from './pages/InvoicesPage';
import { PosEntryPage, PosPage } from './pages/PosPage';
import { ReturnFormPage } from './pages/ReturnFormPage';
import { ReturnsPage } from './pages/ReturnsPage';
import { salesService, type HeldRow, type PosItem, type QuoteRequest, type Sale, type SaleReturn } from './services/sales.service';
import { cashSuggestions } from './utils/sales-text';

vi.setConfig({ testTimeout: 30_000 });
vi.mock('./services/sales.service');
vi.mock('@/features/customers/services/customers.service');
const service = vi.mocked(salesService);

const soap: PosItem = { variantId: 'v1', name: 'Soap', sku: 'SOAP', unit: 'Piece', decimals: 0, price: 45.5, onHand: 3, thumbnail: null, productId: 'p1', productName: 'Soap', option: '', categoryId: 'c1', low: true };
const rice: PosItem = { variantId: 'v2', name: 'Rice', sku: 'RICE', unit: 'Kilogram', decimals: 3, price: 90, onHand: 0, thumbnail: null, productId: 'p2', productName: 'Rice', option: '', categoryId: '', low: true };
const sale: Sale = {
  id: 's1', number: 'C1/26-27/00001', title: 'Tax Invoice', soldAt: '2026-12-25T06:00:00Z', branch: 'Main', register: 'Counter 1', cashier: 'Asha', seller: { name: 'Siva Mart', legalName: 'Siva Foods', address: ['1 Main Road'], phone: '', taxNumber: '33AABCS1429B1ZS' }, customer: null,
  subtotal: 91, discount: 0, taxInclusive: true, taxes: [{ name: 'CGST', ratePercent: 9, taxable: 77.12, amount: 6.94 }, { name: 'SGST', ratePercent: 9, taxable: 77.12, amount: 6.94 }], tax: 13.88, rounding: 0, total: 91,
  lines: [{ name: 'Soap', sku: 'SOAP', unit: 'Piece', hsnCode: '3401', variantId: 'v1', decimals: 0, returned: 0, returnable: true, counted: true, quantity: 2, price: 45.5, amount: 91, discount: 0, taxRatePercent: 18 }], payments: [{ method: 'cash', amount: 91, reference: '' }], received: 100, change: 9, returns: [], cancelled: null, cancellable: true,
};
/** Stands in for the server, only for soap and a percent on the bill. */
const quote = ({ lines, discount }: QuoteRequest) => {
  const quantity = lines[0]?.quantity ?? 0;
  const subtotal = quantity * 45.5;
  const off = discount ? (subtotal * discount.value) / 100 : 0;
  return Promise.resolve({ subtotal, discount: off, taxInclusive: true, taxes: [], tax: 0, rounding: 0, total: subtotal - off, lines: [{ variantId: 'v1', price: 45.5, amount: subtotal, discount: off, net: subtotal, onHand: 3 }] });
};

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  toast.dismiss();
  openShop();
  service.start.mockResolvedValue({ sessionId: 'x1', register: 'Counter 1', branch: 'Main', categories: [{ id: 'c1', name: 'Food', color: 0 }], popular: false, tax: 'charged', discountLimit: null });
  service.items.mockResolvedValue({ items: [soap, rice], total: 2, page: 1, pageSize: 24 });
  service.quote.mockImplementation(quote);
  service.held.mockResolvedValue({ items: [] });
  service.checkout.mockResolvedValue(sale);
  service.get.mockResolvedValue(sale);
  service.list.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
  service.returns.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
  service.filters.mockResolvedValue({ stores: [{ id: 'b1', name: 'Main' }, { id: 'b2', name: 'Second' }], cashiers: [{ id: 'u1', name: 'Asha' }, { id: 'u2', name: 'Ravi' }], today: '2026-12-25' });
});

function show(path = '/pos/x1') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}><ConfirmProvider><MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={ROUTES.pos} element={<PosEntryPage />} /><Route path={ROUTES.posSession} element={<PosPage />} /><Route path={ROUTES.registers} element={<p>Registers page</p>} />
        <Route path={ROUTES.invoices} element={<InvoicesPage />} /><Route path={ROUTES.invoice} element={<InvoicesPage />} />
        <Route path={ROUTES.billingPreferences} element={<BillingPreferencesPage />} /><Route path={ROUTES.newReturn} element={<ReturnFormPage />} /><Route path={ROUTES.returns} element={<ReturnsPage />} /><Route path={ROUTES.return} element={<ReturnsPage />} />
      </Routes>
    </MemoryRouter><Toaster /></ConfirmProvider></QueryClientProvider>,
  );
  return userEvent.setup();
}
const tile = (name: RegExp) => within(screen.getByRole('region', { name: 'Items' })).findByRole('button', { name });
const pay = () => screen.findByRole('button', { name: /^Pay/ });
const total = () => within(screen.getByRole('region', { name: 'Bill' })).getByText('Total').parentElement;
const quantity = () => screen.findByRole('spinbutton', { name: 'Quantity of Soap' });

it('sells for cash and shows the change', async () => {
  const user = show();
  await screen.findByRole('region', { name: 'Items' });
  await user.click(await tile(/^Soap/));
  await user.click(await tile(/^Soap/));
  expect(await tile(/Rice.*Out of stock/)).toBeDisabled();
  expect(await quantity()).toHaveValue('2');
  await waitFor(async () => expect(await pay()).toBeEnabled());
  expect(total()).toHaveTextContent('₹91.00');
  await user.keyboard('{F9}');
  const dialog = within(await screen.findByRole('region', { name: 'Payment' }));
  await user.type(dialog.getByRole('spinbutton', { name: /Cash received/ }), '50');
  await user.click(dialog.getByRole('button', { name: 'Complete Sale' }));
  expect(await dialog.findByText('₹41.00 is still missing.')).toBeVisible();
  expect(service.checkout).not.toHaveBeenCalled();
  await user.click(dialog.getByRole('button', { name: '₹100.00' }));
  expect(dialog.getByRole('status')).toHaveTextContent('Change to give back₹9.00');
  await user.click(dialog.getByRole('button', { name: 'Complete Sale' }));
  const done = within(await screen.findByRole('dialog', { name: 'Bill C1/26-27/00001 is saved' }));
  expect(done.getByText('₹9.00')).toBeVisible();
  expect(service.checkout).toHaveBeenCalledWith({ sessionId: 'x1', discount: null, lines: [{ variantId: 'v1', quantity: 2, discount: null }], customerId: null, payments: [{ method: 'cash', amount: 100, reference: '' }], expectedTotal: 91 }, expect.any(String));
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
  await user.click(done.getByRole('button', { name: 'Print' }));
  expect(print).toHaveBeenCalledOnce();
  await user.click(done.getByRole('button', { name: 'New Bill' }));
  expect(await screen.findByText('The bill is empty')).toBeVisible();
  expect(screen.getByRole('region', { name: 'Last bill' })).toHaveTextContent('Change given back₹9.00');
});

it('goes back from the payment to the same bill, which is locked while the customer pays', async () => {
  const user = show();
  await screen.findByRole('region', { name: 'Items' });
  await user.click(await tile(/^Soap/));
  expect(await tile(/^Soap.*on the bill:\s*1$/)).toBeVisible();
  await waitFor(async () => expect(await pay()).toBeEnabled());
  await user.click(await pay());
  await waitFor(() => expect(screen.getByRole('spinbutton', { name: /Cash received/ })).toHaveFocus());
  expect(screen.getByRole('region', { name: 'Bill' })).toHaveAttribute('inert');
  // Neither key belongs to the payment.
  await user.keyboard('{F8}{F7}');
  expect(screen.queryByRole('dialog')).toBeNull();
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('region', { name: 'Payment' })).toBeNull();
  expect(screen.getByRole('region', { name: 'Bill' })).not.toHaveAttribute('inert');
  expect(await quantity()).toHaveValue('1');
  expect(service.checkout).not.toHaveBeenCalled();
});

it('goes full screen and back, and hides the button where that is not possible', async () => {
  let full: Element | null = null;
  const change = (element: Element | null) => () => { full = element; document.dispatchEvent(new Event('fullscreenchange')); return Promise.resolve(); };
  const fake = { fullscreenEnabled: { value: true, configurable: true }, fullscreenElement: { get: () => full, configurable: true }, exitFullscreen: { value: change(null), configurable: true } };
  Object.defineProperties(document, fake);
  document.documentElement.requestFullscreen = change(document.documentElement);
  const user = show();
  await user.click(await screen.findByRole('button', { name: 'Full screen' }));
  await user.click(await screen.findByRole('button', { name: 'Leave full screen' }));
  expect(await screen.findByRole('button', { name: 'Full screen' })).toBeVisible();
  cleanup();
  for (const name of Object.keys(fake)) Reflect.deleteProperty(document, name);
  show();
  await screen.findByRole('region', { name: 'Items' });
  expect(screen.queryByRole('button', { name: 'Full screen' })).toBeNull();
});

it('changes the quantity on the tile, and takes the last one off the bill', async () => {
  const user = show();
  await screen.findByRole('region', { name: 'Items' });
  expect(await tile(/^Soap.*Only 3 left/)).toBeVisible();
  await user.click(await tile(/^Soap/));
  await user.click(await tile(/^One more Soap/));
  expect(await quantity()).toHaveValue('2');
  await user.click(await tile(/^One less Soap/));
  expect(await quantity()).toHaveValue('1');
  await user.click(await tile(/^One less Soap/));
  expect(screen.getByText('The bill is empty')).toBeVisible();
  expect(await tile(/^Soap/)).toHaveFocus();
});

it('asks for the size of an item with several', async () => {
  const cake = (variantId: string, option: string, price: number, onHand: number): PosItem => ({ ...soap, variantId, name: `Plum Cake (${option})`, price, onHand, productId: 'p3', productName: 'Plum Cake', option, low: false });
  service.items.mockResolvedValue({ items: [cake('c1', '350 g', 260, 0), cake('c2', '700 g', 500, 9), cake('c3', '1 kg', 700, 9)], total: 1, page: 1, pageSize: 24 });
  const user = show();
  await screen.findByRole('region', { name: 'Items' });
  // Not the price of the size that is sold out.
  await user.click(await tile(/^Plum Cake.*from ₹500.00.*3 options/));
  const sizes = within(await screen.findByRole('dialog', { name: 'Plum Cake' }));
  expect(sizes.getByRole('button', { name: /350 g.*Out of stock/ })).toBeDisabled();
  await user.click(sizes.getByRole('button', { name: /^700 g/ }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(await screen.findByRole('spinbutton', { name: 'Quantity of Plum Cake (700 g)' })).toHaveValue('1');
  await user.click(await tile(/^Plum Cake.*on the bill:\s*1$/));
  await user.click(await screen.findByRole('button', { name: 'One more Plum Cake (700 g)' }));
  expect(screen.getByRole('dialog', { name: 'Plum Cake' })).toBeVisible();
  expect(service.scan).not.toHaveBeenCalled();
});

it('starts with the popular items, and searches in all of them', async () => {
  service.start.mockResolvedValue({ sessionId: 'x1', register: 'Counter 1', branch: 'Main', categories: [{ id: 'c1', name: 'Food', color: 9 }], popular: true, tax: 'charged', discountLimit: null });
  const user = show();
  const popular = await screen.findByRole('button', { name: 'Popular' });
  expect(popular).toHaveAttribute('aria-pressed', 'true');
  expect(service.items).toHaveBeenLastCalledWith({ sessionId: 'x1', search: '', page: 1, popular: true }, expect.anything());
  const field = screen.getByRole('searchbox', { name: 'Search or scan an item' });
  await user.type(field, 'ric');
  await waitFor(() => expect(service.items).toHaveBeenLastCalledWith({ sessionId: 'x1', search: 'ric', page: 1 }, expect.anything()));
  expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  await user.clear(field);
  await waitFor(() => expect(popular).toHaveAttribute('aria-pressed', 'true'));
  await user.click(screen.getByRole('button', { name: 'Food' }));
  await waitFor(() => expect(service.items).toHaveBeenLastCalledWith({ sessionId: 'x1', search: '', page: 1, categoryId: 'c1' }, expect.anything()));
});

it('leads from the popular items to the pages of all items', async () => {
  service.start.mockResolvedValue({ sessionId: 'x1', register: 'Counter 1', branch: 'Main', categories: [], popular: true, tax: 'charged', discountLimit: null });
  service.items.mockImplementation(({ page = 1 }) => Promise.resolve({ items: [soap, rice], total: 53, page, pageSize: 24 }));
  const user = show();
  const all = await screen.findByRole('button', { name: 'See All Items' });
  expect(screen.queryByRole('navigation', { name: 'Pages' })).not.toBeInTheDocument();
  await user.click(all);
  expect(await screen.findByText('1 - 24 of 53')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Next page' }));
  expect(await screen.findByText('25 - 48 of 53')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Next page' }));
  expect(await screen.findByText('49 - 53 of 53')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
});

it('prints the last bill again, also after a reload, but not a cancelled one', async () => {
  localStorage.setItem('retovix.last-bill.x1', 's1');
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
  const user = show();
  const last = within(await screen.findByRole('region', { name: 'Last bill' }));
  expect(last.getByText('₹91.00')).toBeVisible();
  expect(last.getByText('₹9.00')).toBeVisible();
  await user.click(last.getByRole('button', { name: 'Print Again' }));
  expect(print).toHaveBeenCalledOnce();
  expect(document.querySelectorAll('.print-area')).toHaveLength(1);
  await user.click(await tile(/^Soap/));
  expect(screen.queryByRole('region', { name: 'Last bill' })).toBeNull();
  cleanup();
  localStorage.removeItem('retovix.bill.x1');
  service.get.mockResolvedValue({ ...sale, cancelled: { at: '2026-12-25T07:00:00Z', by: 'Asha', reason: 'Wrong item' } });
  show();
  await waitFor(() => expect(service.get).toHaveBeenCalledTimes(2));
  expect(screen.queryByRole('region', { name: 'Last bill' })).toBeNull();
});

it('adds scanned items, and searches for words', async () => {
  service.scan.mockResolvedValueOnce(soap).mockResolvedValueOnce(soap).mockRejectedValue(new ApiError('No item.', { kind: 'http', status: 404, code: 'ITEM_CODE_UNKNOWN' }));
  show();
  const field = await screen.findByRole('searchbox', { name: 'Search or scan an item' });
  const scan = (code: string) => {
    fireEvent.change(field, { target: { value: code } });
    fireEvent.keyDown(field, { key: 'Enter' });
  };
  // Two scans without waiting for the first answer.
  scan('8901234567894');
  scan('8901234567894');
  await waitFor(async () => expect(await quantity()).toHaveValue('2'));
  expect(field).toHaveValue('');
  scan('1234567');
  expect(await screen.findByRole('alert')).toHaveTextContent('No item has the barcode 1234567.');
  scan('ric');
  await waitFor(() => expect(field).toHaveValue('ric'));
  await waitFor(() => expect(service.items).toHaveBeenLastCalledWith({ sessionId: 'x1', search: 'ric', page: 1 }, expect.anything()));
});

it('stops at the stock, gives a discount, and keeps the bill after a reload', async () => {
  const user = show();
  await screen.findByRole('region', { name: 'Items' });
  await user.click(await tile(/^Soap/));
  const field = await quantity();
  await user.clear(field);
  expect(await screen.findByText('Enter the quantity')).toBeVisible();
  expect(await pay()).toBeDisabled();
  await user.type(field, '4');
  expect(await screen.findByText('Only 3 in stock')).toBeVisible();
  expect(await pay()).toBeDisabled();
  await user.clear(field);
  await user.type(field, '2');
  await user.click(screen.getByRole('button', { name: 'Add bill discount' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Discount on the bill' }));
  await user.type(dialog.getByRole('spinbutton', { name: /Discount/ }), '10');
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  await waitFor(async () => expect(total()).toHaveTextContent('₹81.90'));

  cleanup();
  show();
  expect(await quantity()).toHaveValue('2');
  expect(await screen.findByRole('button', { name: 'Bill discount (10%)' })).toBeVisible();
});

it('sends the same bill ID again after a lost answer, and shows a changed price', async () => {
  service.checkout.mockRejectedValueOnce(new ApiError('Could not reach the server.', { kind: 'network' }))
    .mockRejectedValueOnce(new ApiError('A price or tax was changed in the meantime. Check the new total.', { kind: 'http', status: 409, code: 'SALE_TOTAL_CHANGED' }));
  const user = show();
  await screen.findByRole('region', { name: 'Items' });
  await user.click(await tile(/^Soap/));
  await waitFor(async () => expect(await pay()).toBeEnabled());
  await user.click(await pay());
  const dialog = within(await screen.findByRole('region', { name: 'Payment' }));
  await user.click(dialog.getByRole('radio', { name: 'UPI' }));
  await user.type(dialog.getByRole('textbox', { name: /Reference/ }), 'U-1');
  await user.click(dialog.getByRole('button', { name: 'Complete Sale' }));
  expect(await dialog.findByText('Could not reach the server.')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Complete Sale' }));
  await waitFor(() => expect(screen.getAllByText(/Check the new total/).length).toBeGreaterThan(0));
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Payment' })).toBeNull());
  const [first, second] = service.checkout.mock.calls;
  expect(first?.[1]).toBe(second?.[1]);
  expect(first?.[0].payments).toEqual([{ method: 'upi', amount: 45.5, reference: 'U-1' }]);
  // Nothing is lost.
  expect(await quantity()).toHaveValue('1');
});

it('finds the open register, or asks to open one', async () => {
  const register = (session: string | null) => ({ id: session ?? 'r1', name: 'Counter 1', branch: 'Main', active: true, storeClosed: false, session: session && { id: session } });
  const list = vi.spyOn(registersService, 'list').mockResolvedValue({ registers: [register(null), register('x1')], branches: [] } as unknown as Registers);
  show('/pos');
  expect(await screen.findByRole('heading', { name: 'Counter 1' })).toBeVisible();
  cleanup();
  list.mockResolvedValue({ registers: [register(null)], branches: [] } as unknown as Registers);
  show('/pos');
  // The only register asks for its cash at once. After closing the window it can still be opened.
  const cash = await screen.findByRole('dialog', { name: 'Open Counter 1' });
  expect(within(cash).getByLabelText(/Opening Cash/)).toBeVisible();
  await userEvent.click(within(cash).getByRole('button', { name: 'Cancel' }));
  expect(await screen.findByRole('heading', { name: 'Open a register to start billing' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Open Counter 1' })).toBeVisible();
  cleanup();
  list.mockResolvedValue({ registers: [register(null), { ...register(null), id: 'r2', name: 'Counter 2' }], branches: [] } as unknown as Registers);
  show('/pos');
  expect(await screen.findByRole('button', { name: 'Open Counter 2' })).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
  cleanup();
  service.start.mockRejectedValue(new ApiError('Closed', { kind: 'http', status: 409, code: 'REGISTER_NOT_OPEN' }));
  show();
  expect(await screen.findByText('This register is not open')).toBeVisible();
});

it('lists invoices and shows one as a receipt', async () => {
  service.list.mockResolvedValue({ items: [{ id: 's1', number: sale.number, soldAt: sale.soldAt, branch: 'Main', register: 'Counter 1', cashier: 'Asha', customer: 'Meena Stores', itemsCount: 1, methods: ['cash', 'upi'], total: 91, refunded: 45.5, cancelled: false }, { id: 's2', number: 'C1/26-27/00002', soldAt: sale.soldAt, branch: 'Main', register: 'Counter 1', cashier: 'Asha', customer: '', itemsCount: 1, methods: ['card'], total: 20, refunded: 0, cancelled: true }], total: 1, page: 1, pageSize: 25 });
  service.get.mockResolvedValue(sale);
  const user = show('/sales/invoices?search=C1');
  expect(await screen.findByText('Cash, UPI')).toBeVisible();
  expect(screen.getByText('₹45.50 returned')).toBeVisible();
  expect(screen.getByText('Meena Stores')).toBeVisible();
  expect(within(screen.getByRole('row', { name: /00002/ })).getByText('Cancelled')).toBeVisible();
  await user.click(screen.getByRole('link', { name: sale.number }));
  const receipt = within(await screen.findByRole('article', { name: `Bill ${sale.number}` }));
  for (const text of ['Tax Invoice', 'GSTIN: 33AABCS1429B1ZS', 'HSN 3401 · Tax 18%', 'CGST 9% on ₹77.12', 'Tax included in the total']) expect(receipt.getByText(text)).toBeVisible();
  // The list and its search stay beside the bill.
  expect(screen.getByRole('link', { name: sale.number })).toHaveAttribute('aria-current', 'true');
  await user.click(screen.getByRole('button', { name: 'Close the bill' }));
  await waitFor(() => expect(screen.queryByRole('article')).toBeNull());
  expect(screen.getByRole('searchbox', { name: 'Search invoices' })).toHaveValue('C1');
  expect(service.list).toHaveBeenCalledTimes(1);
});

it('takes one of two back as damaged, and prints the credit note', async () => {
  const note: SaleReturn = {
    ...sale, id: 'n1', number: 'C1/26-27/R0001', title: 'Credit Note', saleId: 's1', saleNumber: sale.number, returnedAt: sale.soldAt, reason: 'Broken', subtotal: 45.5, total: 45.5, taxes: [],
    lines: [{ name: 'Soap', sku: 'SOAP', unit: 'Piece', hsnCode: '', quantity: 1, price: 45.5, amount: 45.5, discount: 0, taxRatePercent: 18, restocked: false }], refund: { method: 'cash', amount: 45.5, reference: '' },
  };
  vi.spyOn(registersService, 'list').mockResolvedValue({ registers: [{ name: 'Counter 1', session: { id: 'x1' } }], branches: [] } as unknown as Registers);
  service.get.mockResolvedValue({ ...sale, lines: [...sale.lines, { ...(sale.lines[0] as Sale['lines'][number]), variantId: 'v3', name: 'Gift Card', returnable: false }] });
  service.quoteReturn.mockResolvedValue({ subtotal: 45.5, discount: 0, taxInclusive: true, taxes: [], tax: 6.94, rounding: 0, total: 45.5 });
  service.saveReturn.mockRejectedValueOnce(new ApiError('Check the marked fields.', { kind: 'http', status: 400, fieldErrors: { 'lines.0.quantity': 'All of it was returned already' } })).mockResolvedValue(note);
  service.getReturn.mockResolvedValue(note);
  const user = show('/sales/invoices/s1');
  await user.click(await screen.findByRole('button', { name: 'Return' }));
  expect(await screen.findByText('Cannot be returned')).toBeVisible();
  const field = screen.getByRole('spinbutton', { name: 'Quantity of Soap to return' });
  await user.click(screen.getByRole('button', { name: 'Return all' }));
  expect(field).toHaveValue('2');
  await user.clear(field);
  await user.type(field, '1');
  await user.click(await screen.findByRole('radio', { name: 'Damaged' }));
  // On the slip and beside the button.
  expect(await screen.findAllByText('₹45.50')).toHaveLength(2);
  expect(within(screen.getByRole('complementary', { name: 'Preview' })).getByText(/Damaged/)).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Save Return' }));
  expect(await screen.findByText('Write down the reason')).toBeVisible();
  await user.type(screen.getByRole('textbox', { name: /Reason/ }), 'Broken');
  const quotes = service.quoteReturn.mock.calls.length;
  await user.click(screen.getByRole('button', { name: 'Save Return' }));
  expect(await screen.findByText('All of it was returned already')).toBeVisible();
  // The refund is calculated again after a refusal.
  await waitFor(() => expect(service.quoteReturn.mock.calls.length).toBeGreaterThan(quotes));
  await user.click(screen.getByRole('button', { name: 'Save Return' }));
  const paper = within(await screen.findByRole('article', { name: 'Return C1/26-27/R0001' }));
  for (const text of ['Credit Note', sale.number, 'Tax 18% · Damaged', 'Paid back by Cash']) expect(paper.getByText(text)).toBeVisible();
  expect(service.saveReturn).toHaveBeenLastCalledWith('s1', { sessionId: 'x1', lines: [{ variantId: 'v1', quantity: 1, restock: false }], reason: 'Broken', method: 'cash', reference: '', expectedTotal: 45.5 }, service.saveReturn.mock.calls[0]?.[2]);
});

it('limits the invoices by day, store, cashier and payment, and clears all of it', async () => {
  const user = show('/sales/invoices?search=C1&page=3');
  const choose = async (field: string, option: string) => {
    await user.click(await screen.findByRole('combobox', { name: field }));
    await user.click(await screen.findByRole('option', { name: option }));
  };
  await choose('Store', 'Second');
  // Another filter starts at the first page.
  await waitFor(() => expect(service.list).toHaveBeenLastCalledWith({ search: 'C1', page: 1, branchId: 'b2' }, expect.anything()));
  await choose('Cashier', 'Ravi');
  await choose('Paid by', 'UPI');
  await user.click(screen.getByRole('combobox', { name: /^Days/ }));
  await user.click(await screen.findByRole('button', { name: 'Yesterday' }));
  const all = { search: 'C1', page: 1, branchId: 'b2', cashierId: 'u2', method: 'upi', from: '2026-12-24', to: '2026-12-24' };
  await waitFor(() => expect(service.list).toHaveBeenLastCalledWith(all, expect.anything()));
  expect(screen.getByRole('button', { name: 'Filters (4)' })).toHaveAttribute('aria-expanded', 'false');
  await choose('Store', 'Every store');
  await waitFor(() => expect(service.list).toHaveBeenLastCalledWith({ search: 'C1', page: 1, cashierId: 'u2', method: 'upi', from: '2026-12-24', to: '2026-12-24' }, expect.anything()));
  await user.click(await screen.findByRole('button', { name: 'Clear all' }));
  await waitFor(() => expect(service.list).toHaveBeenLastCalledWith({ search: '', page: 1 }, expect.anything()));
  expect(screen.getByRole('searchbox', { name: 'Search invoices' })).toHaveValue('');
  expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
});

it('takes the filters of returns from the address, and shows no choice of one', async () => {
  service.filters.mockResolvedValue({ stores: [{ id: 'b1', name: 'Main' }], cashiers: [{ id: 'u1', name: 'Asha' }], today: '2026-12-25' });
  show('/sales/returns?paid=cash&from=2026-12-01&to=2026-12-25');
  expect(await screen.findByRole('combobox', { name: 'Paid back by' })).toHaveTextContent('Cash');
  expect(service.returns).toHaveBeenLastCalledWith({ search: '', page: 1, method: 'cash', from: '2026-12-01', to: '2026-12-25' }, expect.anything());
  for (const name of ['Store', 'Cashier']) expect(screen.queryByRole('combobox', { name })).toBeNull();
});

it('lists returns with their bills', async () => {
  service.returns.mockResolvedValue({ items: [{ id: 'n1', number: 'C1/26-27/R0001', saleId: 's1', saleNumber: sale.number, returnedAt: sale.soldAt, reason: 'Broken', cashier: 'Asha', method: 'upi', total: 45.5 }], total: 1, page: 1, pageSize: 25 });
  show('/sales/returns');
  expect(await screen.findByRole('link', { name: 'C1/26-27/R0001' })).toHaveAttribute('href', '/sales/returns/n1');
  expect(screen.getByRole('link', { name: sale.number })).toHaveAttribute('href', '/sales/invoices/s1');
  expect(screen.getByText('UPI')).toBeVisible();
});

const row: HeldRow = { id: 'h1', name: 'Blue shirt', heldAt: sale.soldAt, register: 'Counter 2', cashier: 'Ravi', itemsCount: 1, total: 81.9 };

it('puts a bill on hold for the next customer', async () => {
  service.hold.mockRejectedValueOnce(new ApiError('Could not reach the server.', { kind: 'network' })).mockResolvedValue(row);
  const user = show();
  await screen.findByRole('region', { name: 'Items' });
  await user.click(await tile(/^Soap/));
  await waitFor(() => expect(screen.getByRole('button', { name: /^Hold/ })).toBeEnabled());
  await user.keyboard('{F8}');
  const dialog = within(await screen.findByRole('dialog', { name: 'Hold this bill' }));
  await waitFor(() => expect(dialog.getByRole('textbox', { name: /Name or note/ })).toHaveFocus());
  await user.keyboard(' Blue shirt{Enter}');
  expect(await dialog.findByText('Could not reach the server.')).toBeVisible();
  // Behind the dialog, nothing is lost.
  expect(screen.getByRole('spinbutton', { name: 'Quantity of Soap', hidden: true })).toHaveValue('1');
  service.held.mockResolvedValue({ items: [row] });
  await user.click(dialog.getByRole('button', { name: 'Hold Bill' }));
  expect(await screen.findByText('The bill is empty')).toBeVisible();
  const [first, second] = service.hold.mock.calls;
  expect(first).toEqual([{ sessionId: 'x1', discount: null, lines: [{ variantId: 'v1', quantity: 1, discount: null }], name: 'Blue shirt', customerId: null }, expect.any(String)]);
  expect(second?.[1]).toBe(first?.[1]);
  expect((await screen.findAllByRole('button', { name: 'Held Bills (1)' })).length).toBeGreaterThan(0);
});

it('takes a held bill back with its discounts, and deletes one', async () => {
  service.held.mockResolvedValue({ items: [row, { ...row, id: 'h2', name: '' }] });
  service.resume.mockRejectedValueOnce(new ApiError('Another cashier has taken this bill already.', { kind: 'http', status: 409, code: 'HELD_BILL_TAKEN' }))
    .mockResolvedValue({ customer: { id: 'k1', name: 'Meena Stores', phone: '+919840112233' }, discount: { type: 'percent', value: 10 }, lines: [{ variantId: 'v1', name: 'Soap', sku: 'SOAP', unit: 'Piece', decimals: 0, price: 45.5, quantity: 2, discount: null }] });
  const user = show();
  await user.click((await screen.findAllByRole('button', { name: 'Held Bills (2)' }))[0] as HTMLElement);
  const dialog = within(await screen.findByRole('dialog', { name: 'Held bills' }));
  await user.click(await dialog.findByRole('button', { name: /^Delete Bill of/ }));
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(service.deleteHeld).toHaveBeenCalledWith('h2'));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  await user.click(dialog.getByRole('button', { name: 'Take back Blue shirt' }));
  expect((await screen.findAllByText('Another cashier has taken this bill already.')).length).toBeGreaterThan(0);
  await user.click(dialog.getByRole('button', { name: 'Take back Blue shirt' }));
  expect(await quantity()).toHaveValue('2');
  expect(await screen.findByRole('button', { name: 'Bill discount (10%)' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Customer: Meena Stores' })).toBeVisible();
  expect(service.resume.mock.calls[0]).toEqual(service.resume.mock.calls[1]);
  // One bill at a time: it has to wait or be paid first.
  expect(screen.queryByRole('button', { name: /^Held Bills/ })).toBeNull();
});

it('shows what rounding adds, on the bill and on paper', async () => {
  service.quote.mockImplementation(async (request) => ({ ...(await quote(request)), rounding: 0.5, total: 46 }));
  service.checkout.mockResolvedValue({ ...sale, rounding: -0.4, total: 45 });
  const user = show();
  await screen.findByRole('region', { name: 'Items' });
  await user.click(await tile(/^Soap/));
  expect((await screen.findByText('Round off')).nextSibling).toHaveTextContent('+₹0.50');
  await waitFor(async () => expect(await pay()).toBeEnabled());
  await user.click(await pay());
  await user.click(within(await screen.findByRole('region', { name: 'Payment' })).getByRole('button', { name: 'Complete Sale' }));
  await screen.findByRole('dialog', { name: /is saved/ });
  expect(service.checkout.mock.calls[0]?.[0]).toMatchObject({ expectedTotal: 46, payments: [{ method: 'cash', amount: 46 }] });
  expect(screen.getByText('Round off').nextSibling).toHaveTextContent('-₹0.40');
});

it('cancels a bill with a reason, only for who may do it', async () => {
  service.get.mockResolvedValue({ ...sale, payments: [{ method: 'cash', amount: 41, reference: '' }, { method: 'upi', amount: 50, reference: '' }] });
  const user = show('/sales/invoices/s1');
  await user.click(await screen.findByRole('button', { name: 'Cancel Bill' }));
  const dialog = within(await screen.findByRole('dialog', { name: `Cancel bill ${sale.number}?` }));
  expect(dialog.getByText(/₹41.00 by Cash, ₹50.00 by UPI/)).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Cancel Bill' }));
  expect(await dialog.findByText('Write down the reason')).toBeVisible();
  expect(service.cancel).not.toHaveBeenCalled();
  service.cancel.mockRejectedValueOnce(new ApiError('There is not enough cash in the register to give the money back.', { kind: 'http', status: 409, code: 'REGISTER_CASH_SHORT' }));
  await user.type(dialog.getByRole('textbox', { name: /Reason/ }), 'Billed twice');
  await user.click(dialog.getByRole('button', { name: 'Cancel Bill' }));
  expect(await dialog.findByText(/not enough cash/)).toBeVisible();
  const cancelled = { ...sale, cancellable: false, cancelled: { at: sale.soldAt, by: 'Asha', reason: 'Billed twice' } };
  service.cancel.mockResolvedValue(cancelled);
  service.get.mockResolvedValue(cancelled);
  await user.click(dialog.getByRole('button', { name: 'Cancel Bill' }));
  expect(await screen.findByText('This bill is cancelled')).toBeVisible();
  expect(service.cancel).toHaveBeenLastCalledWith('s1', 'Billed twice');
  expect(within(screen.getByRole('article', { name: `Bill ${sale.number}` })).getByText('Cancelled')).toBeVisible();
  for (const name of ['Return', 'Cancel Bill']) expect(screen.queryByRole('button', { name })).toBeNull();

  cleanup();
  openShop(CASHIER);
  service.get.mockResolvedValue(sale);
  show('/sales/invoices/s1');
  expect(await screen.findByRole('button', { name: 'Print' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Cancel Bill' })).toBeNull();
});

const receipt = { paper: 80, lastLine: 'Thank you. Please visit again.' } as const;
it('switches the rounding off', async () => {
  service.settings.mockResolvedValue({ roundTotal: true, discountLimit: null, ...receipt });
  service.saveSettings.mockResolvedValue({ roundTotal: false, discountLimit: null, ...receipt });
  const user = show('/settings/billing-preferences');
  await user.click(await screen.findByRole('switch', { name: 'Round the total' }));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.saveSettings).toHaveBeenCalledWith({ roundTotal: false, discountLimit: null, ...receipt }));
  expect((await screen.findAllByText('Billing preferences saved.')).length).toBeGreaterThan(0);
});

it('sets the highest discount of cashiers, and takes it away again', async () => {
  service.settings.mockResolvedValue({ roundTotal: true, discountLimit: null, ...receipt });
  service.saveSettings.mockImplementation((settings) => Promise.resolve(settings));
  const user = show('/settings/billing-preferences');
  const limited = await screen.findByRole('switch', { name: 'Limit the discount of cashiers' });
  expect(screen.queryByRole('spinbutton')).toBeNull();
  await user.click(limited);
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Enter 0 to 100 percent')).toBeVisible();
  expect(service.saveSettings).not.toHaveBeenCalled();
  await user.type(screen.getByRole('spinbutton', { name: /Highest Discount/ }), '10');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.saveSettings).toHaveBeenLastCalledWith({ roundTotal: true, discountLimit: 10, ...receipt }));
  await user.click(limited);
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.saveSettings).toHaveBeenLastCalledWith({ roundTotal: true, discountLimit: null, ...receipt }));
});

it('prints on narrow paper with the last line of the shop', async () => {
  openShop(CASHIER, { receipt: { paper: 58, lastLine: 'No exchange without this bill.' } });
  localStorage.setItem('retovix.last-bill.x1', 's1');
  show();
  await screen.findByRole('region', { name: 'Last bill' });
  const paper = document.querySelector('.print-area article');
  expect(paper).toHaveClass('w-[48mm]');
  expect(paper).toHaveTextContent(/No exchange without this bill\.$/);
  cleanup();
  openShop(CASHIER, { receipt: { paper: 80, lastLine: '' } });
  show();
  await screen.findByRole('region', { name: 'Last bill' });
  expect(document.querySelector('.print-area article')).toHaveClass('w-[72mm]');
  expect(document.querySelector('.print-area')).not.toHaveTextContent('Thank you');
});

it('chooses the paper and writes the last line', async () => {
  service.settings.mockResolvedValue({ roundTotal: true, discountLimit: null, ...receipt });
  service.saveSettings.mockImplementation((settings) => Promise.resolve(settings));
  const user = show('/settings/billing-preferences');
  await user.click(await screen.findByRole('radio', { name: '58 mm' }));
  const line = screen.getByRole('textbox', { name: /^Last Line/ });
  await user.clear(line);
  await user.type(line, ' See you soon ');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.saveSettings).toHaveBeenCalledWith({ roundTotal: true, discountLimit: null, paper: 58, lastLine: 'See you soon' }));
});

it('keeps a cashier within the discount limit', async () => {
  const start = { sessionId: 'x1', register: 'Counter 1', branch: 'Main', categories: [], popular: false, tax: 'charged' as const };
  service.start.mockResolvedValue({ ...start, discountLimit: 10 });
  const user = show();
  await screen.findByRole('region', { name: 'Items' });
  await user.click(await tile(/^Soap/));
  await waitFor(async () => expect(await pay()).toBeEnabled());
  await user.click(screen.getByRole('button', { name: 'Discount on Soap' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Discount on Soap' }));
  const value = dialog.getByRole('spinbutton', { name: /Discount/ });
  await user.type(value, '11');
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  expect(await dialog.findByText('You can give at most 10%')).toBeVisible();
  await user.clear(value);
  await user.type(value, '10');
  await user.click(dialog.getByRole('button', { name: 'Apply' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(screen.getByRole('button', { name: 'Discount on Soap' })).toHaveTextContent('-10%');

  cleanup();
  localStorage.clear();
  service.start.mockResolvedValue({ ...start, discountLimit: 0 });
  const other = show();
  await screen.findByRole('region', { name: 'Items' });
  await other.click(await tile(/^Soap/));
  expect(await quantity()).toBeVisible();
  for (const name of ['Discount on Soap', 'Add bill discount']) expect(screen.queryByRole('button', { name })).toBeNull();
});

it('bills to a customer, found or added on the way', async () => {
  const meena: Customer = { id: 'k1', name: 'Meena Stores', phone: '+919840112233', taxNumber: '33AABCM1429B1ZS', address: '12 Bazaar Street', bills: 0, spent: 0, lastBillAt: null };
  const customers = vi.mocked(customersService);
  customers.list.mockImplementation(({ search }) => Promise.resolve({ items: search ? [] : [{ ...meena, id: 'k2', name: 'Arun', phone: '' }], total: search ? 0 : 1, page: 1, pageSize: 25 }));
  customers.add.mockRejectedValueOnce(new ApiError('Check the marked fields.', { kind: 'http', status: 400, fieldErrors: { phone: 'Meena has this number already' } })).mockResolvedValue(meena);
  service.checkout.mockRejectedValueOnce(new ApiError('Check the marked fields.', { kind: 'http', status: 400, fieldErrors: { customerId: 'This customer was deleted. Choose another one' } }))
    .mockResolvedValue({ ...sale, customer: { name: meena.name, phone: meena.phone, taxNumber: meena.taxNumber, address: meena.address } });
  const user = show();
  await screen.findByRole('region', { name: 'Items' });
  await user.keyboard('{F7}');
  await user.click(await screen.findByRole('button', { name: /^Arun/ }));
  expect(await screen.findByRole('button', { name: 'Customer: Arun' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Remove Arun from the bill' }));

  await user.click(screen.getByRole('button', { name: /^Add Customer/ }));
  await user.type(await screen.findByRole('searchbox', { name: 'Search customers' }), '98401 12233');
  expect(await screen.findByText('Nobody found.')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'New Customer' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'New Customer' }));
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('Enter the name')).toBeVisible();
  await user.type(dialog.getByRole('textbox', { name: /^Name/ }), 'Meena Stores');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('Meena has this number already')).toBeVisible();
  expect(customers.add).toHaveBeenCalledWith({ name: 'Meena Stores', phone: '+919840112233', taxNumber: '', address: '' });
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await screen.findByRole('button', { name: 'Customer: Meena Stores' })).toBeVisible();

  await user.click(await tile(/^Soap/));
  const complete = async () => {
    await waitFor(async () => expect(await pay()).toBeEnabled());
    await user.click(await pay());
    await user.click(within(await screen.findByRole('region', { name: 'Payment' })).getByRole('button', { name: 'Complete Sale' }));
  };
  await complete();
  await waitFor(() => expect(screen.getAllByText('This customer was deleted. Choose another one').length).toBeGreaterThan(0));
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Payment' })).toBeNull());
  await complete();
  await screen.findByRole('dialog', { name: /is saved/ });
  expect(service.checkout.mock.calls[1]?.[0]).toMatchObject({ customerId: 'k1' });
  for (const text of ['Meena Stores', 'GSTIN', '33AABCM1429B1ZS', '12 Bazaar Street']) expect(screen.getByText(text)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'New Bill' }));
  // The next one is somebody else.
  expect(await screen.findByRole('button', { name: /^Add Customer/ })).toBeVisible();
});

it('suggests the notes that customers give', () => {
  expect(cashSuggestions(226)).toEqual([230, 250, 300, 500]);
  expect(cashSuggestions(500)).toEqual([2000]);
});
