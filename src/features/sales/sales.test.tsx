import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { Toaster } from '@/components/ui/toast';
import { ROUTES } from '@/config/routes';
import { onboardingService } from '@/features/onboarding/services/onboarding.service';
import type { OnboardingState } from '@/features/onboarding/types/onboarding.types';
import { registersService, type Registers } from '@/features/registers/services/registers.service';
import { ApiError } from '@/services/api-error';
import { InvoicePage } from './pages/InvoicePage';
import { InvoicesPage } from './pages/InvoicesPage';
import { PosEntryPage, PosPage } from './pages/PosPage';
import { ReturnFormPage } from './pages/ReturnFormPage';
import { ReturnPage } from './pages/ReturnPage';
import { ReturnsPage } from './pages/ReturnsPage';
import { salesService, type PosItem, type QuoteRequest, type Sale, type SaleReturn } from './services/sales.service';
import { cashSuggestions } from './utils/sales-text';

vi.setConfig({ testTimeout: 30_000 });
vi.mock('./services/sales.service');
const service = vi.mocked(salesService);

const soap: PosItem = { variantId: 'v1', name: 'Soap', sku: 'SOAP', unit: 'Piece', decimals: 0, price: 45.5, onHand: 3, thumbnail: null };
const rice: PosItem = { variantId: 'v2', name: 'Rice', sku: 'RICE', unit: 'Kilogram', decimals: 3, price: 90, onHand: 0, thumbnail: null };
const sale: Sale = {
  id: 's1', number: 'C1/26-27/00001', title: 'Tax Invoice', soldAt: '2026-12-25T06:00:00Z', branch: 'Main', register: 'Counter 1', cashier: 'Asha', seller: { name: 'Siva Mart', legalName: 'Siva Foods', address: ['1 Main Road'], phone: '', taxNumber: '33AABCS1429B1ZS' },
  subtotal: 91, discount: 0, taxInclusive: true, taxes: [{ name: 'CGST', ratePercent: 9, taxable: 77.12, amount: 6.94 }, { name: 'SGST', ratePercent: 9, taxable: 77.12, amount: 6.94 }], tax: 13.88, total: 91,
  lines: [{ name: 'Soap', sku: 'SOAP', unit: 'Piece', hsnCode: '3401', variantId: 'v1', decimals: 0, returned: 0, returnable: true, counted: true, quantity: 2, price: 45.5, amount: 91, discount: 0, taxRatePercent: 18 }], payments: [{ method: 'cash', amount: 91, reference: '' }], received: 100, change: 9, returns: [],
};
/** Stands in for the server, only for soap and a percent on the bill. */
const quote = ({ lines, discount }: QuoteRequest) => {
  const quantity = lines[0]?.quantity ?? 0;
  const subtotal = quantity * 45.5;
  const off = discount ? (subtotal * discount.value) / 100 : 0;
  return Promise.resolve({ subtotal, discount: off, taxInclusive: true, taxes: [], tax: 0, total: subtotal - off, lines: [{ variantId: 'v1', price: 45.5, amount: subtotal, discount: off, net: subtotal, onHand: 3 }] });
};

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  vi.spyOn(onboardingService, 'getOnboardingState').mockResolvedValue({ completed: true, currencyTax: { currency: 'INR' } } as OnboardingState);
  service.start.mockResolvedValue({ sessionId: 'x1', register: 'Counter 1', branch: 'Main', categories: [{ id: 'c1', name: 'Food' }], tax: 'charged' });
  service.items.mockResolvedValue({ items: [soap, rice], total: 2, page: 1, pageSize: 24 });
  service.quote.mockImplementation(quote);
  service.checkout.mockResolvedValue(sale);
});

function show(path = '/pos/x1') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}><ConfirmProvider><MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={ROUTES.pos} element={<PosEntryPage />} /><Route path={ROUTES.posSession} element={<PosPage />} /><Route path={ROUTES.registers} element={<p>Registers page</p>} />
        <Route path={ROUTES.invoices} element={<InvoicesPage />} /><Route path={ROUTES.invoice} element={<InvoicePage />} />
        <Route path={ROUTES.newReturn} element={<ReturnFormPage />} /><Route path={ROUTES.returns} element={<ReturnsPage />} /><Route path={ROUTES.return} element={<ReturnPage />} />
      </Routes>
    </MemoryRouter><Toaster /></ConfirmProvider></QueryClientProvider>,
  );
  return userEvent.setup();
}
const tile = (name: RegExp) => within(screen.getByRole('region', { name: 'Items' })).findByRole('button', { name });
const pay = () => screen.findByRole('button', { name: /^Pay/ });
const quantity = () => screen.findByRole('spinbutton', { name: 'Quantity of Soap' });

it('sells for cash and shows the change', async () => {
  const user = show();
  await screen.findByRole('region', { name: 'Items' });
  await user.click(await tile(/^Soap/));
  await user.click(await tile(/^Soap/));
  expect(await tile(/Rice.*Out of stock/)).toBeDisabled();
  expect(await quantity()).toHaveValue('2');
  await waitFor(async () => expect(await pay()).toBeEnabled());
  expect(await pay()).toHaveTextContent('₹91.00');
  await user.keyboard('{F9}');
  const dialog = within(await screen.findByRole('dialog', { name: 'Payment' }));
  await user.type(dialog.getByRole('spinbutton', { name: /Cash received/ }), '50');
  await user.click(dialog.getByRole('button', { name: 'Complete Sale' }));
  expect(await dialog.findByText('₹41.00 is still missing.')).toBeVisible();
  expect(service.checkout).not.toHaveBeenCalled();
  await user.click(dialog.getByRole('button', { name: '₹100.00' }));
  expect(dialog.getByRole('status')).toHaveTextContent('Change to give back₹9.00');
  await user.click(dialog.getByRole('button', { name: 'Complete Sale' }));
  const done = within(await screen.findByRole('dialog', { name: 'Bill C1/26-27/00001 is saved' }));
  expect(done.getByText('₹9.00')).toBeVisible();
  expect(service.checkout).toHaveBeenCalledWith({ sessionId: 'x1', discount: null, lines: [{ variantId: 'v1', quantity: 2, discount: null }], payments: [{ method: 'cash', amount: 100, reference: '' }], expectedTotal: 91 }, expect.any(String));
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
  await user.click(done.getByRole('button', { name: 'Print' }));
  expect(print).toHaveBeenCalledOnce();
  await user.click(done.getByRole('button', { name: 'New Bill' }));
  expect(await screen.findByText('The bill is empty')).toBeVisible();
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
  await waitFor(async () => expect(await pay()).toHaveTextContent('₹81.90'));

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
  const dialog = within(await screen.findByRole('dialog', { name: 'Payment' }));
  await user.click(dialog.getByRole('radio', { name: 'UPI' }));
  await user.type(dialog.getByRole('textbox', { name: /Reference/ }), 'U-1');
  await user.click(dialog.getByRole('button', { name: 'Complete Sale' }));
  expect(await dialog.findByText('Could not reach the server.')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Complete Sale' }));
  await waitFor(() => expect(screen.getAllByText(/Check the new total/).length).toBeGreaterThan(0));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Payment' })).toBeNull());
  const [first, second] = service.checkout.mock.calls;
  expect(first?.[1]).toBe(second?.[1]);
  expect(first?.[0].payments).toEqual([{ method: 'upi', amount: 45.5, reference: 'U-1' }]);
  // Nothing is lost.
  expect(await quantity()).toHaveValue('1');
});

it('finds the open register, or sends to the registers', async () => {
  const register = (session: string | null) => ({ session: session && { id: session } });
  const list = vi.spyOn(registersService, 'list').mockResolvedValue({ registers: [register(null), register('x1')], branches: [] } as unknown as Registers);
  show('/pos');
  expect(await screen.findByRole('heading', { name: 'Counter 1' })).toBeVisible();
  cleanup();
  list.mockResolvedValue({ registers: [register(null)], branches: [] } as unknown as Registers);
  show('/pos');
  expect(await screen.findByText('Registers page')).toBeVisible();
  cleanup();
  service.start.mockRejectedValue(new ApiError('Closed', { kind: 'http', status: 409, code: 'REGISTER_NOT_OPEN' }));
  show();
  expect(await screen.findByText('This register is not open')).toBeVisible();
});

it('lists invoices and shows one as a receipt', async () => {
  service.list.mockResolvedValue({ items: [{ id: 's1', number: sale.number, soldAt: sale.soldAt, branch: 'Main', register: 'Counter 1', cashier: 'Asha', itemsCount: 1, methods: ['cash', 'upi'], total: 91, refunded: 45.5 }], total: 1, page: 1, pageSize: 25 });
  service.get.mockResolvedValue(sale);
  const user = show('/sales/invoices');
  expect(await screen.findByText('Cash, UPI')).toBeVisible();
  expect(screen.getByText('₹45.50 returned')).toBeVisible();
  await user.click(screen.getByRole('link', { name: sale.number }));
  const receipt = within(await screen.findByRole('article', { name: `Bill ${sale.number}` }));
  for (const text of ['Tax Invoice', 'GSTIN: 33AABCS1429B1ZS', 'HSN 3401 · Tax 18%', 'CGST 9% on ₹77.12', 'Tax included in the total']) expect(receipt.getByText(text)).toBeVisible();
});

it('takes one of two back as damaged, and prints the credit note', async () => {
  const note: SaleReturn = {
    ...sale, id: 'n1', number: 'C1/26-27/R0001', title: 'Credit Note', saleId: 's1', saleNumber: sale.number, returnedAt: sale.soldAt, reason: 'Broken', subtotal: 45.5, total: 45.5, taxes: [],
    lines: [{ name: 'Soap', sku: 'SOAP', unit: 'Piece', hsnCode: '', quantity: 1, price: 45.5, amount: 45.5, discount: 0, taxRatePercent: 18, restocked: false }], refund: { method: 'cash', amount: 45.5, reference: '' },
  };
  vi.spyOn(registersService, 'list').mockResolvedValue({ registers: [{ name: 'Counter 1', session: { id: 'x1' } }], branches: [] } as unknown as Registers);
  service.get.mockResolvedValue({ ...sale, lines: [...sale.lines, { ...(sale.lines[0] as Sale['lines'][number]), variantId: 'v3', name: 'Gift Card', returnable: false }] });
  service.quoteReturn.mockResolvedValue({ subtotal: 45.5, discount: 0, taxInclusive: true, taxes: [], tax: 6.94, total: 45.5 });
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
  expect(await screen.findByText('₹45.50')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Save Return' }));
  expect(await screen.findByText('Write down the reason')).toBeVisible();
  await user.type(screen.getByRole('textbox', { name: /Reason/ }), 'Broken');
  await user.click(screen.getByRole('button', { name: 'Save Return' }));
  expect(await screen.findByText('All of it was returned already')).toBeVisible();
  await waitFor(() => expect(service.quoteReturn.mock.calls.length).toBeGreaterThan(1));
  await user.click(screen.getByRole('button', { name: 'Save Return' }));
  const paper = within(await screen.findByRole('article', { name: 'Return C1/26-27/R0001' }));
  for (const text of ['Credit Note', sale.number, 'Tax 18% · Damaged', 'Paid back by Cash']) expect(paper.getByText(text)).toBeVisible();
  expect(service.saveReturn).toHaveBeenLastCalledWith('s1', { sessionId: 'x1', lines: [{ variantId: 'v1', quantity: 1, restock: false }], reason: 'Broken', method: 'cash', reference: '', expectedTotal: 45.5 }, service.saveReturn.mock.calls[0]?.[2]);
});

it('lists returns with their bills', async () => {
  service.returns.mockResolvedValue({ items: [{ id: 'n1', number: 'C1/26-27/R0001', saleId: 's1', saleNumber: sale.number, returnedAt: sale.soldAt, reason: 'Broken', cashier: 'Asha', method: 'upi', total: 45.5 }], total: 1, page: 1, pageSize: 25 });
  show('/sales/returns');
  expect(await screen.findByRole('link', { name: 'C1/26-27/R0001' })).toHaveAttribute('href', '/sales/returns/n1');
  expect(screen.getByRole('link', { name: sale.number })).toHaveAttribute('href', '/sales/invoices/s1');
  expect(screen.getByText('UPI')).toBeVisible();
});

it('suggests the notes that customers give', () => {
  expect(cashSuggestions(226)).toEqual([230, 250, 300, 500]);
  expect(cashSuggestions(500)).toEqual([2000]);
});
