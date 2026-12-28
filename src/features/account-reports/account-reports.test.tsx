import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ROUTES } from '@/config/routes';
import { accountsService, type Account, type Accounts } from '@/features/accounts/services/accounts.service';
import * as dom from '@/utils/dom';
import { BalanceSheetPage } from './pages/BalanceSheetPage';
import { CashFlowPage } from './pages/CashFlowPage';
import { StatementPage } from './pages/StatementPage';
import { TrialBalancePage } from './pages/TrialBalancePage';
import { accountReportsService, type BalanceSheet, type CashFlow, type Statement, type StatementLine, type TrialBalance } from './services/account-reports.service';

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
const trial: TrialBalance = {
  startDate: '2026-12-01', date: '2026-12-28', total: 22_500, stock: 840,
  rows: [
    { row: 'account', name: 'Cash', debit: 1000, credit: 0 }, { row: 'stock_start', name: '', debit: 900, credit: 0 }, { row: 'tax', name: '', debit: 0, credit: 13.88 },
    { row: 'expense', name: 'Other', debit: 500, credit: 0 }, { row: 'income', name: 'Other', debit: 0, credit: 120 },
  ],
};
const sheet: BalanceSheet = {
  startDate: '2026-12-01', date: '2026-12-28', hasTotal: 21_840, owesTotal: 713.88, shareTotal: 21_126.12, share: { start: 21_900, putIn: 3000, tookOut: 250, profit: -3523.88 },
  has: [{ row: 'account', name: 'Cash', amount: 21_000 }, { row: 'stock', name: '', amount: 840 }], owes: [{ row: 'goods_unpaid', name: '', amount: 700 }, { row: 'tax', name: '', amount: 13.88 }],
  profit: { sales: 77.12, returns: 0, goodsCost: 760, stockStart: 900, purchases: 700, stockNow: 840, income: 120, expenses: 2961, differences: 0 },
};
const service = vi.mocked(accountReportsService);
vi.mock('./services/account-reports.service', () => ({ accountReportsService: { statement: vi.fn(), cashFlow: vi.fn(), trialBalance: vi.fn(), balanceSheet: vi.fn() } }));
vi.mock('@/features/accounts/services/accounts.service', () => ({ accountsService: { list: vi.fn() } }));
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(accountsService.list).mockResolvedValue(accounts);
  service.statement.mockResolvedValue(statement);
  service.cashFlow.mockResolvedValue(flow);
  service.trialBalance.mockResolvedValue(trial);
  service.balanceSheet.mockResolvedValue(sheet);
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

it('shows debit and credit on the chosen day', async () => {
  const user = show(TrialBalancePage, `${ROUTES.trialBalance}?date=2026-12-20`);
  const table = within(await screen.findByRole('table', { name: 'On 28 Dec 2026' }));
  expect(service.trialBalance).toHaveBeenCalledWith('2026-12-20', expect.anything());
  expect(table.getByRole('row', { name: /GST to pay/ })).toHaveTextContent('₹13.88');
  // The same name on both sides.
  expect(table.getByRole('row', { name: /Other Expense/ })).toHaveTextContent('₹500.00');
  expect(table.getByRole('row', { name: /Other Income/ })).toHaveTextContent('₹120.00');
  expect(table.getByRole('row', { name: /Total/ })).toHaveTextContent('₹22,500.00₹22,500.00');
  expect(screen.getByText('₹840.00')).toBeVisible();
  const field = screen.getByRole('textbox', { name: 'On' });
  await user.clear(field);
  await user.type(field, '05/12/2026{Enter}');
  await waitFor(() => expect(service.trialBalance).toHaveBeenLastCalledWith('2026-12-05', expect.anything()));
});

it('shows what the shop has and owes, and the loss', async () => {
  const save = vi.spyOn(dom, 'saveFile').mockImplementation(() => undefined);
  const user = show(BalanceSheetPage, ROUTES.balanceSheet);
  expect(within(await screen.findByRole('table', { name: 'What you have (assets)' })).getByRole('row', { name: /Total/ })).toHaveTextContent('₹21,840.00');
  expect(service.balanceSheet).toHaveBeenCalledWith('2026-12-28', expect.anything());
  expect(screen.getByRole('row', { name: /Goods received, not paid yet/ })).toHaveTextContent('Stock Purchase');
  const share = within(screen.getByRole('table', { name: 'Your share (equity)' }));
  expect(share.getByRole('row', { name: /Owner took out/ })).toHaveTextContent('-₹250.00');
  expect(share.getByRole('row', { name: /Loss so far/ })).toHaveTextContent('-₹3,523.88');
  expect(screen.getByRole('row', { name: /Cost of goods/ })).toHaveTextContent('Stock at the start ₹900.00 + bought ₹700.00 - stock now ₹840.00');
  await user.click(screen.getByRole('button', { name: 'Download' }));
  await user.click(screen.getByRole('menuitem', { name: 'Excel file' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith('Balance sheet 2026-12-28.xlsx', expect.any(Blob)));
});

it.each([['the statement', StatementPage], ['the cash flow', CashFlowPage], ['the trial balance', TrialBalancePage], ['the balance sheet', BalanceSheetPage]])('asks for the accounts before %s', async (_name, page) => {
  vi.mocked(accountsService.list).mockResolvedValue({ ...accounts, startDate: null, sales: null, accounts: [] });
  show(page, '/');
  expect(await screen.findByText('Accounts come first')).toBeVisible();
  expect(service.statement).not.toHaveBeenCalled();
  expect(service.cashFlow).not.toHaveBeenCalled();
  expect(service.trialBalance).not.toHaveBeenCalled();
  expect(service.balanceSheet).not.toHaveBeenCalled();
});
