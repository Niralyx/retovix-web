import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ROUTES } from '@/config/routes';
import { ApiError } from '@/services/api-error';
import { openShop } from '@/test/open-shop';
import { downloadCsv } from '@/utils/dom';
import { CashierReportPage } from './pages/CashierReportPage';
import { ItemReportPage } from './pages/ItemReportPage';
import { ProfitReportPage } from './pages/ProfitReportPage';
import { SalesReportPage } from './pages/SalesReportPage';
import { StockReportPage } from './pages/StockReportPage';
import { TaxReportPage } from './pages/TaxReportPage';
import { reportsService } from './services/reports.service';

vi.setConfig({ testTimeout: 30_000 });
vi.mock('./services/reports.service');
vi.mock('@/utils/dom', async (original) => ({ ...(await original<object>()), downloadCsv: vi.fn() }));
const service = vi.mocked(reportsService);

const month = { from: '2026-12-01', to: '2026-12-25', branchId: undefined };

beforeEach(() => {
  vi.resetAllMocks();
  openShop();
  service.options.mockResolvedValue({ stores: [{ id: 'b1', name: 'Main Branch' }, { id: 'b2', name: 'Anna Nagar' }], today: '2026-12-25' });
  const totals = { bills: 2, sales: 363, returns: 45.5, net: 317.5, tax: 38.98 };
  service.sales.mockResolvedValue({
    totals, payments: [{ method: 'cash', received: 263, refunded: 45.5, net: 217.5 }, { method: 'upi', received: 100, refunded: 0, net: 100 }],
    days: [{ date: '2026-12-25', bills: 1, sales: 181, returns: 45.5, net: 135.5, tax: 11.22 }, { date: '2026-12-22', bills: 1, sales: 182, returns: 0, net: 182, tax: 27.76 }],
  });
  service.items.mockResolvedValue({ total: 612, items: [{ variantId: 'v1', name: 'Rice', sku: 'RICE', unit: 'Kilogram', quantity: 2.5, amount: 225 }, { variantId: 'v2', name: 'Soap', sku: 'SOAP', unit: 'Piece', quantity: -1, amount: -45.5 }] });
  const soap = { ratePercent: 18, taxable: 77.12, cgst: 6.94, sgst: 6.94, tax: 13.88 };
  const free = { ratePercent: 0, taxable: 20, cgst: 0, sgst: 0, tax: 0 };
  service.tax.mockResolvedValue({ totals: { taxable: 97.12, cgst: 6.94, sgst: 6.94, tax: 13.88 }, rounding: -0.5, rates: [{ name: '', ...free }, { name: '', ...soap }], hsn: [{ hsnCode: '', unit: '', quantity: 1, ...free }, { hsnCode: '3401', unit: 'Piece', quantity: 2, ...soap }] });
});

function show(path: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={[path]}>
      <Routes><Route path={ROUTES.salesReport} element={<SalesReportPage />} /><Route path={ROUTES.itemReport} element={<ItemReportPage />} /><Route path={ROUTES.taxReport} element={<TaxReportPage />} />
        <Route path={ROUTES.profitReport} element={<ProfitReportPage />} /><Route path={ROUTES.cashierReport} element={<CashierReportPage />} /><Route path={ROUTES.stockReport} element={<StockReportPage />} />
     </Routes>
    </MemoryRouter></QueryClientProvider>,
  );
  return userEvent.setup();
}
const cells = (table: string) => within(screen.getByRole('table', { name: table })).getAllByRole('row').map((row) => [...row.children].map((cell) => cell.textContent));
const file = () => vi.mocked(downloadCsv).mock.lastCall;

it('shows the sales of this month, of other days and of one store', async () => {
  const user = show('/reports/sales');
  await screen.findByRole('table', { name: 'Sales by day' });
  expect(service.sales).toHaveBeenLastCalledWith(month, expect.anything());
  expect(cells('Sales by day')).toEqual([
    ['Date', 'Bills', 'Sales', 'Returns', 'Tax', 'Sales after returns'], [expect.stringContaining('25'), '1', '₹181.00', '₹45.50', '₹11.22', '₹135.50'], [expect.stringContaining('22'), '1', '₹182.00', '₹0.00', '₹27.76', '₹182.00'],
    ['Total', '2', '₹363.00', '₹45.50', '₹38.98', '₹317.50'],
  ]);
  expect(cells('Payments')).toEqual([['Paid by', 'Received', 'Paid back', 'Net'], ['Cash', '₹263.00', '₹45.50', '₹217.50'], ['UPI', '₹100.00', '₹0.00', '₹100.00']]);

  await user.click(screen.getByRole('combobox', { name: /^Days/ }));
  await user.click(await screen.findByRole('button', { name: 'Last month' }));
  await waitFor(() => expect(service.sales).toHaveBeenLastCalledWith({ from: '2026-11-01', to: '2026-11-30', branchId: undefined }, expect.anything()));
  await user.click(screen.getByRole('combobox', { name: /^Store/ }));
  await user.click(await screen.findByRole('option', { name: 'Anna Nagar' }));
  await waitFor(() => expect(service.sales).toHaveBeenLastCalledWith({ from: '2026-11-01', to: '2026-11-30', branchId: 'b2' }, expect.anything()));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Download' })).toBeEnabled());
  await user.click(screen.getByRole('button', { name: 'Download' }));
  expect(file()?.[0]).toBe('sales-anna-nagar-2026-11-01-2026-11-30.csv');
  expect(file()?.[1].split('\r\n')).toEqual(['Date,Bills,Sales,Returns,Sales after returns,Tax', '2026-12-25,1,181,45.5,135.5,11.22', '2026-12-22,1,182,0,182,27.76', 'Total,2,363,45.5,317.5,38.98', '', 'Paid by,Received,Paid back,Net', 'Cash,263,45.5,217.5', 'UPI,100,0,100']);
});

it('says so when nothing was sold, and when loading failed', async () => {
  service.sales.mockRejectedValueOnce(new ApiError('The server did not answer.', { kind: 'http', status: 500 })).mockResolvedValue({ totals: { bills: 0, sales: 0, returns: 0, net: 0, tax: 0 }, days: [], payments: [] });
  service.options.mockResolvedValue({ stores: [{ id: 'b1', name: 'Main Branch' }], today: '2026-12-25' });
  const user = show('/reports/sales?from=2026-12-24&to=2026-12-24');
  await user.click(await screen.findByRole('button', { name: /again|retry/i }));
  expect(await screen.findByText('No sales on these days')).toBeVisible();
  expect(service.sales).toHaveBeenLastCalledWith({ from: '2026-12-24', to: '2026-12-24', branchId: undefined }, expect.anything());
  expect(screen.getByRole('button', { name: 'Download' })).toBeDisabled();
  // With one store there is nothing to choose.
  expect(screen.queryByRole('combobox', { name: /^Store/ })).toBeNull();
});

it('lists the best-selling items by amount or quantity', async () => {
  const user = show('/reports/items');
  await screen.findByText('The first 2 of 612 items. After discounts and returns, with tax.');
  expect(cells('Items')).toEqual([['Item', 'Quantity', 'Amount'], ['RiceRICE', '2.5 Kilogram', '₹225.00'], ['SoapSOAP', '-1 Piece', '-₹45.50']]);
  expect(service.items).toHaveBeenLastCalledWith({ ...month, sort: 'amount' }, expect.anything());
  await user.click(screen.getByRole('combobox', { name: /^Order/ }));
  await user.click(await screen.findByRole('option', { name: 'By quantity' }));
  await waitFor(() => expect(service.items).toHaveBeenLastCalledWith({ ...month, sort: 'quantity' }, expect.anything()));
});

it('adds up the tax by rate and by HSN code', async () => {
  const user = show('/reports/tax');
  await screen.findByRole('table', { name: 'By rate' });
  expect(cells('By rate')).toEqual([['Rate', 'Taxable amount', 'CGST', 'SGST', 'Tax'], ['No tax', '₹20.00', '₹0.00', '₹0.00', '₹0.00'], ['18%', '₹77.12', '₹6.94', '₹6.94', '₹13.88'], ['Total', '₹97.12', '₹6.94', '₹6.94', '₹13.88']]);
  expect(cells('By HSN code').slice(1)).toEqual([['No codeNo tax', '1', '₹20.00', '₹0.00', '₹0.00', '₹0.00'], ['340118%', '2 Piece', '₹77.12', '₹6.94', '₹6.94', '₹13.88']]);
  expect(screen.getByText('₹110.50')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Download' }));
  expect(file()?.[0]).toBe('tax-2026-12-01-2026-12-25.csv');
  expect(file()?.[1]).toContain('\r\nRound off,-0.5\r\n\r\nHSN code,Rate %,Quantity,Unit,Taxable amount,CGST,SGST,Tax\r\n');
});

it('has no CGST and HSN codes outside India', async () => {
  openShop(undefined, { currency: 'USD' });
  service.tax.mockResolvedValue({ totals: { taxable: 100, cgst: 0, sgst: 0, tax: 8 }, rounding: 0, rates: [{ name: 'Sales tax', ratePercent: 8, taxable: 100, cgst: 0, sgst: 0, tax: 8 }], hsn: [] });
  show('/reports/tax');
  await screen.findByRole('table', { name: 'By rate' });
  await waitFor(() => expect(cells('By rate')[1]).toEqual(['Sales tax · 8%', '$100.00', '$8.00']));
  expect(screen.queryByRole('table', { name: 'By HSN code' })).toBeNull();
});

const profit = { sales: 182.84, cost: 120, grossProfit: 62.84, lostGoods: 30, expenses: 100, income: 0, result: -67.16 };

it('works out the profit from the sales down to the result', async () => {
  service.profit.mockResolvedValue({
    totals: profit, days: [{ date: '2026-12-25', sales: 182.84, cost: 120, profit: 62.84 }], total: 2, withoutCost: 1,
    items: [{ variantId: 'v1', name: 'Rice', sku: 'RICE', sales: 162.84, cost: 120, profit: 42.84 }, { variantId: 'v3', name: 'Delivery', sku: '', sales: 20, cost: 0, profit: 20 }],
  });
  const user = show('/reports/profit');
  await screen.findByText(/^Loss /);
  expect(service.profit).toHaveBeenLastCalledWith(month, expect.anything());
  const steps = cells('How it is worked out');
  expect(steps.map((row) => row[1])).toEqual(['Amount', '₹182.84', '-₹120.00', '₹62.84', '-₹30.00', '-₹100.00', '₹0.00', '-₹67.16']);
  expect(steps[3]?.[0]).toBe('Profit on sales34.4% of the sales');
  expect(cells('Profit by item').slice(1)).toEqual([['RiceRICE', '₹162.84', '₹120.00', '₹42.84'], ['Delivery', '₹20.00', '₹0.00', '₹20.00']]);
  expect(screen.getByText(/1 item was sold without a cost price/)).toBeVisible();
  expect(cells('Profit by day').at(-1)).toEqual(['Total', '₹182.84', '₹120.00', '₹62.84']);
  await user.click(screen.getByRole('button', { name: 'Download' }));
  expect(file()?.[0]).toBe('profit-2026-12-01-2026-12-25.csv');
  expect(file()?.[1]).toContain('Other income,0\r\nLoss,-67.16\r\n\r\nItem,SKU,Sales,Cost,Profit\r\nRice,RICE,162.84,120,42.84');
});

it('shows expenses also when nothing was sold', async () => {
  service.profit.mockResolvedValue({ totals: { ...profit, sales: 0, cost: 0, grossProfit: 0, lostGoods: 0, result: -100 }, days: [], items: [], total: 0, withoutCost: 0 });
  show('/reports/profit');
  await screen.findByRole('table', { name: 'How it is worked out' });
  expect(screen.queryByRole('table', { name: 'Profit by item' })).toBeNull();
});

it('compares the cashiers and shows missing cash', async () => {
  const none = { bills: 0, sales: 0, returns: 0, net: 0, discounts: 0, cancelledBills: 0, cancelledAmount: 0 };
  service.cashiers.mockResolvedValue({
    totals: { bills: 2, sales: 171, returns: 45.5, net: 125.5, discounts: 10, cancelledBills: 1, cancelledAmount: 90 },
    cashiers: [{ ...none, id: 'u1', name: 'Asha K', bills: 2, sales: 171, net: 171, discounts: 10, cancelledBills: 1, cancelledAmount: 90 }, { ...none, id: 'u2', name: '', returns: 45.5, net: -45.5 }],
    registers: [{ registerId: 'r1', register: 'Counter 1', store: 'Main Branch', closings: 3, over: 2, short: 5.5 }],
  });
  const user = show('/reports/cashiers');
  await screen.findByRole('table', { name: 'Cashiers' });
  expect(cells('Cashiers').slice(1)).toEqual([
    ['Asha K', '2', '₹171.00', '₹0.00', '₹10.00', '1 · ₹90.00', '₹171.00'], ['No name', '0', '₹0.00', '₹45.50', '₹0.00', '0', '-₹45.50'], ['Total', '2', '₹171.00', '₹45.50', '₹10.00', '1 · ₹90.00', '₹125.50'],
  ]);
  expect(cells('Cash at closings')[1]).toEqual(['Counter 1Main Branch', '3', '₹2.00', '₹5.50']);
  await user.click(screen.getByRole('button', { name: 'Download' }));
  expect(file()?.[1]).toContain('Register,Store,Closings,Too much,Missing\r\nCounter 1,Main Branch,3,2,5.5');
});

it('shows the value of the stock on one day', async () => {
  service.stock.mockResolvedValue({
    value: 1170, total: 3, withoutCost: 1, stores: [{ name: 'Main Branch', items: 3, value: 1170 }], categories: [{ name: 'Food', items: 1, value: 930 }, { name: '', items: 2, value: 240 }],
    items: [{ variantId: 'v1', name: 'Rice', sku: 'RICE', unit: 'Kilogram', quantity: 15, unitCost: 62, value: 930 }],
  });
  const user = show('/reports/stock');
  await screen.findByRole('table', { name: 'By category' });
  expect(service.stock).toHaveBeenLastCalledWith({ date: '2026-12-25', branchId: undefined }, expect.anything());
  expect(cells('By category').slice(1)).toEqual([['Food', '1', '₹930.00'], ['No category', '2', '₹240.00']]);
  expect(screen.queryByRole('table', { name: 'By store' })).toBeNull();
  expect(cells('Items')[1]).toEqual(['RiceRICE', '15 Kilogram', '₹62.00', '₹930.00']);
  const field = screen.getByRole('textbox', { name: 'On' });
  await user.clear(field);
  await user.type(field, '05/12/2026{Enter}');
  await waitFor(() => expect(service.stock).toHaveBeenLastCalledWith({ date: '2026-12-05', branchId: undefined }, expect.anything()));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Download' })).toBeEnabled());
  await user.click(screen.getByRole('button', { name: 'Download' }));
  expect(file()?.[0]).toBe('stock-value-2026-12-05.csv');
});
