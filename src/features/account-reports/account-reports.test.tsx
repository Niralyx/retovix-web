import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ROUTES } from '@/config/routes';
import { accountsService, type Account, type Accounts } from '@/features/accounts/services/accounts.service';
import * as dom from '@/utils/dom';
import { CashFlowPage } from './pages/CashFlowPage';
import { StatementPage } from './pages/StatementPage';
import { accountReportsService, type CashFlow, type Statement, type StatementLine } from './services/account-reports.service';

vi.setConfig({ testTimeout: 30_000 });
const cash: Account = { id: 'a1', name: 'Cash', kind: 'cash', last4: '', openingBalance: 1000, openedOn: '2026-12-01', moneyIn: 0, moneyOut: 0, balance: 1000, active: true, used: true };
const bank: Account = { ...cash, id: 'a2', name: 'HDFC Bank', kind: 'bank', last4: '4821' };
const accounts: Accounts = { today: '2026-12-28', startDate: '2026-12-01', sales: { from: '2026-12-01', cash: 'a1', upi: 'a2', card: 'a2' }, total: 21_000, accounts: [cash, bank] };
const line = (changes: Partial<StatementLine>): StatementLine => ({ date: '2026-12-20', source: 'bills', method: null, recordId: null, number: '', text: '', other: '', isBack: false, moneyIn: 0, moneyOut: 0, balance: 0, ...changes });
const statement: Statement = {
  account: bank, from: '2026-12-01', to: '2026-12-28', opening: 20_000, moneyIn: 13_600, moneyOut: 8250, closing: 25_350, total: 30, page: 1, pageSize: 25,
  items: [
    line({ method: 'upi', moneyIn: 5000, balance: 25_000 }), line({ source: 'expenses', recordId: 'e1', number: 'EXP-00001', text: 'Shop rent', moneyOut: 8000, balance: 17_000 }),
    line({ source: 'transfers', recordId: 't1', number: 'TRF-00001', text: 'Slip 44', other: 'Cash', moneyIn: 600, balance: 17_600 }), line({ source: 'transfers', recordId: 't2', number: 'TRF-00002', moneyOut: 250, balance: 17_350 }),
    line({ source: 'expenses', recordId: 'e1', number: 'EXP-00001', text: 'Shop rent', isBack: true, moneyIn: 8000, balance: 25_350 }),
  ],
};
const flow: CashFlow = {
  from: '2026-12-01', to: '2026-12-28', opening: 21_000, moneyIn: 10_050, moneyOut: 8045.5, closing: 23_004.5,
  comesFrom: [{ group: 'sales', method: 'upi', name: '', amount: 5050 }, { group: 'owner', method: null, name: '', amount: 5000 }],
  goesTo: [{ group: 'refunds', method: 'cash', name: '', amount: 45.5 }, { group: 'expenses', method: null, name: 'Rent', amount: 8000 }],
  accounts: [{ ...cash, opening: 1000, moneyIn: 0, moneyOut: 45.5, moved: -600, closing: 354.5 }, { ...bank, opening: 20_000, moneyIn: 10_050, moneyOut: 8000, moved: 600, closing: 22_650 }],
  days: [{ date: '2026-12-20', moneyIn: 10_050, moneyOut: 8045.5, closing: 23_004.5 }],
};
const service = vi.mocked(accountReportsService);
vi.mock('./services/account-reports.service', () => ({ accountReportsService: { statement: vi.fn(), cashFlow: vi.fn() } }));
vi.mock('@/features/accounts/services/accounts.service', () => ({ accountsService: { list: vi.fn() } }));
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(accountsService.list).mockResolvedValue(accounts);
  service.statement.mockResolvedValue(statement);
  service.cashFlow.mockResolvedValue(flow);
});

function show(page: typeof StatementPage, path: string) {
  const Page = page;
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={[path]}><Page /></MemoryRouter></QueryClientProvider>);
  return userEvent.setup();
}

it('shows each movement of an account with its balance, and links to where it is from', async () => {
  const user = show(StatementPage, `${ROUTES.statement}?account=a2`);
  const table = within(await screen.findByRole('table', { name: 'Every movement' }));
  expect(service.statement).toHaveBeenCalledWith('a2', { from: '2026-12-01', to: '2026-12-28', page: 1 }, expect.anything());
  expect(table.getByRole('row', { name: /Start balance/ })).toHaveTextContent('₹20,000.00');
  expect(table.getByRole('link', { name: 'UPI sales of the day' })).toHaveAttribute('href', '/sales/invoices?from=2026-12-20&to=2026-12-20&paid=upi');
  expect(table.getAllByRole('link', { name: 'Shop rent' })[0]).toHaveAttribute('href', '/accounts/expenses/e1');
  expect(table.getByRole('row', { name: /From Cash/ })).toHaveTextContent('TRF-00001 · Slip 44');
  expect(table.getByRole('row', { name: /Owner took out/ })).toHaveTextContent('₹17,350.00');
  expect(table.getByRole('row', { name: /Reversed/ })).toHaveTextContent('₹25,350.00');
  await user.click(screen.getByRole('button', { name: 'Next page' }));
  await waitFor(() => expect(service.statement).toHaveBeenLastCalledWith('a2', expect.objectContaining({ page: 2 }), expect.anything()));
  // Another account starts at its first page.
  await user.click(screen.getByRole('combobox', { name: 'Account' }));
  await user.click(await screen.findByRole('option', { name: 'Cash' }));
  await waitFor(() => expect(service.statement).toHaveBeenLastCalledWith('a1', expect.objectContaining({ page: 1 }), expect.anything()));
});

it('shows where money came from and went to', async () => {
  show(CashFlowPage, `${ROUTES.cashFlow}?from=2026-12-01&to=2026-12-28`);
  const came = within(await screen.findByRole('table', { name: 'Money in' }));
  expect(came.getByRole('row', { name: /Sales, UPI/ })).toHaveTextContent('₹5,050.00');
  expect(came.getByRole('row', { name: /Owner put in/ })).toBeVisible();
  const went = within(screen.getByRole('table', { name: 'Money out' }));
  expect(went.getByRole('row', { name: /Refunds, Cash/ })).toBeVisible();
  expect(went.getByRole('row', { name: /Total/ })).toHaveTextContent('₹8,045.50');
  expect(screen.getByRole('link', { name: 'HDFC Bank ··4821' })).toHaveAttribute('href', '/accounts/statement?account=a2&from=2026-12-01&to=2026-12-28');
  expect(within(screen.getByRole('table', { name: 'By day' })).getByRole('row', { name: /20 Dec 2026/ })).toHaveTextContent('₹23,004.50');
});

it('makes Excel files with all lines', async () => {
  const save = vi.spyOn(dom, 'saveFile').mockImplementation(() => undefined);
  const user = show(StatementPage, `${ROUTES.statement}?account=a2`);
  await screen.findByRole('table', { name: 'Every movement' });
  await user.click(screen.getByRole('button', { name: 'Download' }));
  await user.click(screen.getByRole('menuitem', { name: 'Excel file' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith('Statement HDFC Bank 2026-12-01 to 2026-12-28.xlsx', expect.any(Blob)));
  expect(service.statement).toHaveBeenLastCalledWith('a2', { from: '2026-12-01', to: '2026-12-28' });
});

it.each([['the statement', StatementPage], ['the cash flow', CashFlowPage]])('asks for the accounts before %s', async (_name, page) => {
  vi.mocked(accountsService.list).mockResolvedValue({ ...accounts, startDate: null, sales: null, accounts: [] });
  show(page, '/');
  expect(await screen.findByText('Accounts come first')).toBeVisible();
  expect(service.statement).not.toHaveBeenCalled();
  expect(service.cashFlow).not.toHaveBeenCalled();
});
