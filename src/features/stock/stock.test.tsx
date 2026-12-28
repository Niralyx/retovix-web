import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { ROUTES } from '@/config/routes';
import { checkRows, guessMapping, keyOf } from '@/features/import/utils/check-rows';
import { ApiError } from '@/services/api-error';
import { CASHIER, openShop } from '@/test/open-shop';
import { openingStockImport } from './data/opening-stock-import';
import { AdjustmentFormPage } from './pages/AdjustmentFormPage';
import { AdjustmentsPage } from './pages/AdjustmentsPage';
import { StockHistoryPage } from './pages/StockHistoryPage';
import { stockService, type Adjustment, type StockHistory, type StockRow } from './services/stock.service';

vi.setConfig({ testTimeout: 30_000 });
vi.mock('./services/stock.service');
const service = vi.mocked(stockService);

const rice: StockRow = { variantId: 'v1', name: 'Rice', sku: 'RICE', unit: 'Kilogram', decimals: 3, onHand: 2.5, unitCost: 50 };
const soap: StockRow = { variantId: 'v2', name: 'Soap', sku: '', unit: 'Piece', decimals: 0, onHand: 0, unitCost: null };
const saved: Adjustment = {
  id: 'a1', number: 'ADJ-00001', date: '2026-12-25', branch: 'Main', reason: 'count', reference: 'C-7', note: 'Yearly count', itemsCount: 1, value: 25, createdBy: 'Asha', createdAt: '2026-12-25T06:00:00Z', reversed: false, reversal: null,
  lines: [{ variantId: 'v1', name: 'Rice', sku: 'RICE', unit: 'Kilogram', before: 2.5, change: 0.5, after: 3, value: 25 }],
};

beforeEach(() => {
  vi.resetAllMocks();
  openShop();
  service.options.mockResolvedValue({ branches: [{ id: 'b1', name: 'Main' }], today: '2026-12-25' });
  service.search.mockResolvedValue([rice, soap]);
  service.adjust.mockResolvedValue(saved);
  service.adjustment.mockResolvedValue(saved);
  service.adjustments.mockResolvedValue({ items: [saved], total: 1, page: 1, pageSize: 25 });
});

function show(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}><ConfirmProvider><MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={ROUTES.stockHistory} element={<StockHistoryPage />} /><Route path={ROUTES.adjustments} element={<AdjustmentsPage />} /><Route path={ROUTES.newAdjustment} element={<AdjustmentFormPage />} /><Route path={ROUTES.adjustment} element={<AdjustmentsPage />} />
      </Routes>
    </MemoryRouter></ConfirmProvider></QueryClientProvider>,
  );
  return userEvent.setup();
}
const choose = async (user: ReturnType<typeof userEvent.setup>, field: RegExp, option: RegExp) => {
  await user.click(await screen.findByRole('combobox', { name: field }));
  await user.click(await screen.findByRole('option', { name: option }));
};
const box = (name: string) => screen.getByRole('spinbutton', { name });

const history: StockHistory = {
  name: 'Shirt', unit: 'Piece', onHand: 7, stores: [{ id: 'b1', name: 'Main' }], variants: [{ id: 'v1', name: 'S' }, { id: 'v2', name: 'M' }], today: '2026-12-25', total: 4, page: 1, pageSize: 25,
  items: [
    { id: 'm4', at: '2026-12-25T06:00:00Z', forDate: null, store: 'Main', variant: 'S', change: 1, after: 7, source: 'sale', undone: true, refId: 's1', number: 'C1/26-27/00001', by: 'Ravi', reason: 'Billed twice' },
    { id: 'm3', at: '2026-12-24T06:00:00Z', forDate: null, store: 'Main', variant: 'S', change: -1, after: 6, source: 'sale', undone: false, refId: 's1', number: 'C1/26-27/00001', by: 'Asha', reason: '' },
    { id: 'm2', at: '2026-12-23T06:00:00Z', forDate: '2026-12-01', store: 'Main', variant: 'M', change: -2, after: 4, source: 'adjustment', undone: false, refId: 'a1', number: 'ADJ-00001', by: 'Asha', reason: 'damaged' },
    { id: 'm1', at: '2026-12-22T06:00:00Z', forDate: null, store: 'Main', variant: 'S', change: 7, after: 7, source: 'import', undone: false, refId: 'i1', number: 'stock.xlsx', by: 'Asha', reason: '' },
  ],
};

it('shows why the stock of an item changed, with links to the papers', async () => {
  service.history.mockResolvedValue(history);
  const user = show('/inventory/items/i1/history');
  expect(await screen.findByRole('heading', { name: 'Stock History of Shirt' })).toBeVisible();
  for (const text of ['Bill cancelled', 'Billed twice', 'Sold', 'Damaged', 'Opening stock imported']) expect(screen.getByText(text)).toBeVisible();
  expect(screen.getAllByText('for 1 Dec 2026')[0]).toBeVisible();
  expect((await screen.findAllByRole('link', { name: 'C1/26-27/00001' }))[0]).toHaveAttribute('href', '/sales/invoices/s1');
  expect(screen.getByRole('link', { name: 'ADJ-00001' })).toHaveAttribute('href', '/inventory/adjustments/a1');
  expect(screen.getByRole('link', { name: 'Back to the item' })).toHaveAttribute('href', '/inventory/items?item=i1');
  expect(screen.queryByRole('combobox', { name: 'Store' })).toBeNull();
  service.history.mockResolvedValue({ ...history, items: [], total: 0 });
  await choose(user, /Variant/, /^M$/);
  await waitFor(() => expect(service.history).toHaveBeenLastCalledWith('i1', { page: 1, variantId: 'v2' }, expect.anything()));
  await user.click(await screen.findByRole('button', { name: 'Clear all' }));
  await waitFor(() => expect(service.history).toHaveBeenLastCalledWith('i1', { page: 1 }, expect.anything()));
});

it('links only what the person may open', async () => {
  openShop(CASHIER);
  service.history.mockResolvedValue(history);
  show('/inventory/items/i1/history');
  expect(await screen.findByText('ADJ-00001')).toBeVisible();
  await waitFor(() => expect(screen.getAllByRole('link', { name: 'C1/26-27/00001' })).toHaveLength(2));
  for (const name of ['ADJ-00001', 'stock.xlsx']) expect(screen.queryByRole('link', { name })).toBeNull();
});

it('says what is missing, then saves a count', async () => {
  const user = show(ROUTES.newAdjustment);
  await user.click(await screen.findByRole('button', { name: 'Save' }));
  // The placeholder and the error.
  await waitFor(() => expect(screen.getAllByText('Select an item')).toHaveLength(2));
  expect(screen.getAllByText('Select a reason')).toHaveLength(2);
  expect(service.adjust).not.toHaveBeenCalled();
  // One store: there is nothing to choose.
  expect(screen.queryByRole('combobox', { name: /Store/ })).toBeNull();
  await choose(user, /^Reason/, /Stock count/);
  await choose(user, /Name of item 1/, /Rice/);
  expect(screen.getByText('2.5 Kilogram')).toBeVisible();
  expect(box('Cost price of item 1')).toHaveValue('50');
  // The counted quantity gives the change, and the other way round.
  await user.type(box('New quantity of item 1'), '3');
  await user.tab();
  expect(box('Change of item 1')).toHaveValue('0.5');
  await user.click(screen.getByRole('button', { name: 'Add another item' }));
  await choose(user, /Name of item 2/, /Soap/);
  await user.type(box('Change of item 2'), '4');
  await user.tab();
  expect(box('New quantity of item 2')).toHaveValue('4');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Enter the cost price')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Remove item 2' }));
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByRole('heading', { name: 'ADJ-00001' })).toBeVisible();
  expect(service.adjust.mock.calls[0]?.[0]).toEqual({ branchId: 'b1', date: '2026-12-25', reason: 'count', reference: '', note: '', lines: [{ variantId: 'v1', quantity: 0.5, unitCost: 50 }] });
});

it('takes out stock without a cost, and shows what the server refuses at its field', async () => {
  service.adjust.mockRejectedValueOnce(new ApiError('Check the marked fields.', { kind: 'http', status: 400, fieldErrors: { 'lines.0.quantity': 'Only 1 in stock' } }));
  const user = show(ROUTES.newAdjustment);
  await choose(user, /^Reason/, /Damaged/);
  await choose(user, /Name of item 1/, /Rice/);
  expect(screen.getByText('Leaves at its average cost')).toBeVisible();
  await user.type(box('Change of item 1'), '2');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Write -2 to take out')).toBeVisible();
  await user.clear(box('Change of item 1'));
  await user.type(box('Change of item 1'), '-3');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Only 2.5 in stock')).toBeVisible();
  await user.clear(box('Change of item 1'));
  await user.type(box('Change of item 1'), '-2');
  await user.click(screen.getByRole('button', { name: 'Save' }));
  expect(await screen.findByText('Only 1 in stock')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await screen.findByRole('heading', { name: 'ADJ-00001' });
  const [first, second] = service.adjust.mock.calls;
  expect(second?.[0].lines).toEqual([{ variantId: 'v1', quantity: -2, unitCost: null }]);
  // The same request, so that a lost answer never changes the stock twice.
  expect(second?.[1]).toBe(first?.[1]);
});

it('starts with opening stock from the checklist, and asks for the store when there are more', async () => {
  service.options.mockResolvedValue({ branches: [{ id: 'b1', name: 'Main' }, { id: 'b2', name: 'Chennai' }], today: '2026-12-25' });
  const user = show(`${ROUTES.newAdjustment}?reason=opening`);
  expect(await screen.findByRole('combobox', { name: /^Reason/ })).toHaveTextContent('Opening stock');
  await choose(user, /Name of item 1/, /Rice/);
  await choose(user, /Store/, /Chennai/);
  // Every store has its own stock.
  expect(screen.queryByText('2.5 Kilogram')).toBeNull();
  await user.click(screen.getByRole('combobox', { name: /Name of item 1/ }));
  await waitFor(() => expect(service.search).toHaveBeenLastCalledWith('b2', '', expect.anything()));
});

it('lists adjustments, and undoes one', async () => {
  service.adjustments.mockResolvedValue({ items: [saved], total: 30, page: 1, pageSize: 25 });
  const user = show(ROUTES.adjustments);
  const line = within(await screen.findByRole('row', { name: /ADJ-00001/ }));
  for (const text of ['Stock count', '25 Dec 2026', 'Yearly count', 'C-7', '₹25.00', 'Asha']) expect(line.getByText(text)).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Next page' }));
  await waitFor(() => expect(service.adjustments).toHaveBeenLastCalledWith({ search: '', page: 2 }, expect.anything()));
  await user.click(screen.getByRole('link', { name: 'ADJ-00001' }));
  expect(await screen.findByText('+0.5 Kilogram')).toBeVisible();
  service.reverse.mockRejectedValueOnce(new ApiError('Some of this stock is already gone', { kind: 'http', status: 409 })).mockResolvedValueOnce(saved);
  await user.click(screen.getByRole('button', { name: 'Undo' }));
  await user.click(await screen.findByRole('button', { name: 'Undo adjustment' }));
  expect(await screen.findByText('Some of this stock is already gone')).toBeVisible();
  service.adjustment.mockResolvedValue({ ...saved, reversed: true, reversal: { at: '2026-12-25T07:00:00Z', by: 'Asha' } });
  await user.click(screen.getByRole('button', { name: 'Undo adjustment' }));
  expect(await screen.findByText('This adjustment was undone')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
});

it('reads opening stock files, for one store and for more', () => {
  const headings = ['Item Code', 'Qty', 'Rate', 'Branch'];
  const table = { headings, rows: [['RICE', '5', '40', 'Main'], ['rice', 2, '', 'Chennai'], ['RICE', 1, '', ''], ['', 1, '', ''], ['X', -1, '', '']].map((cells, i) => ({ row: i + 2, cells })) };
  const read = (names: string[]) => {
    const config = openingStockImport(names.map((name, i) => ({ id: `b${i + 1}`, name })));
    return checkRows(config, table, guessMapping(config, headings), '.').map(({ record, problems }) => [keyOf(config, record), problems[0]]);
  };
  const same = [['', 'SKU is missing'], ['x', 'Quantity must be 0 or more']];
  expect(read(['Main'])).toEqual([['rice', undefined], ['rice', 'SKU rice is already in row 2'], ['rice', 'SKU RICE is already in row 2'], ...same]);
  // A row without a store goes to the first one.
  expect(read(['Main', 'Chennai'])).toEqual([['b1/rice', undefined], ['b2/rice', undefined], ['rice', 'SKU RICE is already in row 2 for this store'], ...same]);
});
