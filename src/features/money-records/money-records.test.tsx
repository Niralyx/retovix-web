import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { ROUTES } from '@/config/routes';
import { ApiError } from '@/services/api-error';
import * as dom from '@/utils/dom';
import { ExpenseCategoriesPage, ExpensesPage, IncomeCategoriesPage, IncomePage } from './pages/KindPages';
import { expensesService, incomeService, type MoneyRecord, type RecordOptions } from './services/money-records.service';

vi.setConfig({ testTimeout: 30_000 });
const expense = (changes: Partial<MoneyRecord> = {}): MoneyRecord => ({
  id: 'e1', number: 'EXP-00001', date: '2026-12-20', name: 'Shop rent', note: 'December', categoryId: 'c1', category: 'Rent', stock: false, amount: 25_000, branchId: 'b1', branch: 'Main', accountId: 'a2', account: 'HDFC Bank', sessionId: null, register: '',
  status: 'approved', createdBy: 'Prakash', createdAt: '2026-12-20T05:00:00.000Z', approvedBy: 'Lakshmi', approvedAt: '2026-12-21T05:00:00.000Z', reversal: null, ...changes,
});
const tea = expense({ id: 'e2', number: 'EXP-00002', name: 'Tea', note: '', category: 'Tea and Snacks', categoryId: 'c2', amount: 40, accountId: 'a1', account: 'Cash', sessionId: 's1', register: 'Counter 1', status: 'pending', approvedBy: '', approvedAt: null });
const options: RecordOptions = {
  ready: true, today: '2026-12-28', stores: [{ id: 'b1', name: 'Main' }], registers: [{ sessionId: 's1', name: 'Counter 1', branchId: 'b1', branch: 'Main' }],
  categories: [{ id: 'c1', name: 'Rent', stock: false, tax: false, active: true }, { id: 'c2', name: 'Tea and Snacks', stock: false, tax: false, active: true }, { id: 'c3', name: 'Old', stock: false, tax: false, active: false }, { id: 'c4', name: 'Stock Purchase', stock: true, tax: false, active: true }],
  accounts: [{ id: 'a1', name: 'Cash', kind: 'cash', last4: '', openedOn: '2026-12-01' }, { id: 'a2', name: 'HDFC Bank', kind: 'bank', last4: '4821', openedOn: '2026-12-01' }],
};
const page = { items: [tea, expense()], total: 2, page: 1, pageSize: 25, approvedAmount: 25_000, pendingAmount: 40 };
const ALL = ['expense.add', 'expense.approve', 'income.add', 'income.approve', 'account.manage'];
let permissions = ALL;
vi.mock('@/features/auth', () => ({ usePermission: () => ({ can: (one: string) => permissions.includes(one) }) }));
const service = vi.mocked(expensesService);
const income = vi.mocked(incomeService);
vi.mock('./services/money-records.service', () => {
  const fake = () => Object.fromEntries(['options', 'list', 'file', 'one', 'add', 'update', 'approve', 'reverse', 'remove', 'categories', 'addCategory', 'updateCategory', 'removeCategory'].map((name) => [name, vi.fn()]));
  return { expensesService: fake(), incomeService: fake() };
});
beforeEach(() => {
  vi.clearAllMocks();
  permissions = ALL;
  service.options.mockResolvedValue(options);
  service.list.mockResolvedValue(page);
  service.file.mockResolvedValue(page);
  service.one.mockImplementation((id) => Promise.resolve(id === 'e2' ? tea : expense()));
  for (const change of [service.add, service.update, service.approve, service.reverse]) change.mockResolvedValue(expense());
  service.categories.mockResolvedValue([{ id: 'c1', name: 'Rent', description: 'Shop', active: true, stock: false, tax: false, records: 3 }, { id: 'c5', name: 'Pooja', description: '', active: true, stock: false, tax: false, records: 0 }, { id: 'c4', name: 'Stock Purchase', description: 'Goods that you buy to sell', active: true, stock: true, tax: false, records: 0 }]);
});

function show(path: string = ROUTES.expenses) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ConfirmProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path={ROUTES.expenses} element={<ExpensesPage />} /><Route path={ROUTES.expense} element={<ExpensesPage />} /><Route path={ROUTES.expenseCategories} element={<ExpenseCategoriesPage />} />
            <Route path={ROUTES.income} element={<IncomePage />} /><Route path={ROUTES.incomeCategories} element={<IncomeCategoriesPage />} />
          </Routes>
        </MemoryRouter>
      </ConfirmProvider>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}
type User = ReturnType<typeof show>;
const menu = async (user: User, of: string, item: string) => {
  await user.click(await screen.findByRole('button', { name: `Actions for ${of}` }));
  await user.click(screen.getByRole('menuitem', { name: item }));
};
const choose = async (user: User, field: RegExp, option: string) => {
  await user.click(screen.getByRole('combobox', { name: field }));
  await user.click(await screen.findByRole('option', { name: option }));
};

it('lists the expenses with their totals, and filters at once', async () => {
  const user = show();
  expect(await screen.findByRole('row', { name: /Tea/ })).toHaveTextContent('Pending');
  expect(screen.getByRole('row', { name: /Shop rent/ })).toHaveTextContent('₹25,000.00');
  expect(screen.getByText('Approved', { selector: 'dt' }).parentElement).toHaveTextContent('₹25,000.00');
  await choose(user, /Status/, 'Pending');
  await waitFor(() => expect(service.list).toHaveBeenLastCalledWith({ search: '', page: 1, status: 'pending' }, expect.anything()));
  service.list.mockResolvedValue({ ...page, items: [], total: 0 });
  await user.type(screen.getByRole('searchbox', { name: 'Search expenses' }), 'gas');
  await waitFor(() => expect(service.list).toHaveBeenLastCalledWith({ search: 'gas', page: 1, status: 'pending' }, expect.anything()));
  await user.click(await screen.findByRole('button', { name: 'Clear all' }));
  await waitFor(() => expect(service.list).toHaveBeenLastCalledWith({ search: '', page: 1 }, expect.anything()));
});

it('adds an expense from the bank, with the answer of the server below the field', async () => {
  service.add.mockRejectedValueOnce(new ApiError('Check the marked fields.', { kind: 'http', status: 400, fieldErrors: { date: 'This account begins later' } }));
  const user = show(`${ROUTES.expenses}?new=1`);
  const dialog = within(await screen.findByRole('dialog', { name: 'New Expense' }));
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('Choose what it was paid from')).toBeVisible();
  expect(service.add).not.toHaveBeenCalled();
  await user.type(dialog.getByRole('textbox', { name: /^Name/ }), ' Gas ');
  await user.type(dialog.getByRole('spinbutton', { name: /Amount/ }), '950.5');
  await user.click(dialog.getByRole('combobox', { name: /Category/ }));
  expect(screen.queryByRole('option', { name: 'Old' })).not.toBeInTheDocument();
  await user.click(await screen.findByRole('option', { name: 'Stock Purchase' }));
  expect(dialog.getByText(/become a cost when they are sold/)).toBeVisible();
  await choose(user, /Paid From/, 'HDFC Bank ··4821');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('This account begins later')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  const request = { name: 'Gas', categoryId: 'c4', amount: 950.5, accountId: 'a2', sessionId: null, date: '2026-12-28', branchId: 'b1', note: '' };
  expect(service.add).toHaveBeenLastCalledWith(request, expect.any(String));
  // The same number of the request, so it cannot be saved twice.
  expect(service.add.mock.calls[0]?.[1]).toBe(service.add.mock.calls[1]?.[1]);
});

it('pays from an open register, today', async () => {
  permissions = ['expense.add'];
  const user = show(`${ROUTES.expenses}?new=1`);
  const dialog = within(await screen.findByRole('dialog', { name: 'New Expense' }));
  expect(dialog.getByText(/must approve it/)).toBeVisible();
  await user.type(dialog.getByRole('textbox', { name: /^Name/ }), 'Milk');
  await user.type(dialog.getByRole('spinbutton', { name: /Amount/ }), '60');
  await choose(user, /Category/, 'Tea and Snacks');
  await choose(user, /Paid From/, 'Counter 1');
  expect(dialog.queryByText('Paid On')).not.toBeInTheDocument();
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.add).toHaveBeenCalledWith(expect.objectContaining({ accountId: null, sessionId: 's1', date: '2026-12-28', branchId: 'b1' }), expect.any(String)));
});

it('approves, edits and deletes a pending one, and reverses an approved one', async () => {
  const user = show();
  await menu(user, 'EXP-00002', 'Approve');
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Approve' }));
  await waitFor(() => expect(service.approve).toHaveBeenCalledWith('e2'));

  await menu(user, 'EXP-00002', 'Edit');
  const edit = within(await screen.findByRole('dialog', { name: 'Edit EXP-00002' }));
  // The register has paid already.
  expect(edit.queryByRole('spinbutton', { name: /Amount/ })).not.toBeInTheDocument();
  await user.type(edit.getByRole('textbox', { name: /^Name/ }), ' and milk');
  await user.click(edit.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.update).toHaveBeenCalledWith('e2', expect.objectContaining({ name: 'Tea and milk', amount: 40, sessionId: 's1', date: '2026-12-20' })));

  await menu(user, 'EXP-00001', 'Reverse');
  const reverse = within(await screen.findByRole('dialog', { name: 'Reverse EXP-00001?' }));
  await user.click(reverse.getByRole('button', { name: 'Reverse Expense' }));
  expect(await reverse.findByText('Write down the reason')).toBeVisible();
  await user.type(reverse.getByRole('textbox', { name: /Reason/ }), 'Entered twice');
  await user.click(reverse.getByRole('button', { name: 'Reverse Expense' }));
  await waitFor(() => expect(service.reverse).toHaveBeenCalledWith('e1', 'Entered twice'));
});

it('shows one beside the list, and closes it when it is deleted', async () => {
  permissions = ['expense.add'];
  service.remove.mockResolvedValue(null);
  const user = show(`${ROUTES.expenses}/e2`);
  const details = within(await screen.findByRole('region', { name: 'Details of the expense' }));
  expect(await details.findByText('Cash · Counter 1')).toBeVisible();
  expect(details.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
  await user.click(details.getByRole('button', { name: 'Delete' }));
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(screen.queryByRole('region', { name: 'Details of the expense' })).not.toBeInTheDocument());
  expect(service.remove).toHaveBeenCalledWith('e2');
  expect(screen.queryByRole('button', { name: 'Actions for EXP-00001' })).not.toBeInTheDocument();
});

it('makes an Excel file and a paper of everything that was found', async () => {
  const save = vi.spyOn(dom, 'saveFile').mockImplementation(() => undefined);
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
  const user = show(`${ROUTES.expenses}?from=2026-12-01&to=2026-12-28`);
  await screen.findByRole('row', { name: /Tea/ });
  await user.click(screen.getByRole('button', { name: 'Download' }));
  await user.click(screen.getByRole('menuitem', { name: 'Excel file' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith('Expenses 2026-12-01 to 2026-12-28.xlsx', expect.any(Blob)));
  expect(service.file).toHaveBeenCalledWith({ search: '', from: '2026-12-01', to: '2026-12-28' });
  await user.click(screen.getByRole('button', { name: 'Download' }));
  await user.click(screen.getByRole('menuitem', { name: 'Print or save as PDF' }));
  await waitFor(() => expect(print).toHaveBeenCalled());
  expect(document.querySelector('.print-area')).toHaveTextContent('Approved: ₹25,000.00');
  window.dispatchEvent(new Event('afterprint'));
  await waitFor(() => expect(document.querySelector('.print-area')).toBeNull());
});

it('asks for the accounts first', async () => {
  service.options.mockResolvedValue({ ...options, ready: false, accounts: [] });
  service.list.mockResolvedValue({ ...page, items: [], total: 0 });
  show();
  expect(await screen.findByText('Accounts come first')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Set Up Accounts' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'New Expense' })).not.toBeInTheDocument();
});

it('keeps categories: only unused ones can be deleted, and the one for goods is fixed', async () => {
  const user = show(ROUTES.expenseCategories);
  await user.click(await screen.findByRole('button', { name: 'Actions for Rent' }));
  expect(screen.queryByRole('menuitem', { name: 'Delete' })).not.toBeInTheDocument();
  await user.click(screen.getByRole('menuitem', { name: 'Stop using' }));
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Stop Using' }));
  await waitFor(() => expect(service.updateCategory).toHaveBeenCalledWith('c1', { name: 'Rent', description: 'Shop', active: false }));
  expect(screen.queryByRole('button', { name: 'Actions for Stock Purchase' })).not.toBeInTheDocument();
  await menu(user, 'Pooja', 'Delete');
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(service.removeCategory).toHaveBeenCalledWith('c5'));
  await user.click(screen.getByRole('button', { name: 'New Category' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'New Category' }));
  await user.type(dialog.getByRole('textbox', { name: /^Name/ }), 'Gas');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.addCategory).toHaveBeenCalledWith({ name: 'Gas', description: '', active: true }));
});

it('has the same pages for income, with its own words', async () => {
  const commission = expense({ id: 'i1', number: 'INC-00001', name: 'Commission', category: 'Commission', amount: 500, status: 'pending', approvedBy: '', approvedAt: null, accountId: 'a1', account: 'Cash', sessionId: 's1', register: 'Counter 1' });
  income.options.mockResolvedValue({ ...options, categories: [{ id: 'k1', name: 'Commission', stock: false, tax: false, active: true }] });
  income.list.mockResolvedValue({ ...page, items: [commission], total: 1 });
  income.add.mockResolvedValue(commission);
  income.approve.mockResolvedValue(commission);
  const save = vi.spyOn(dom, 'saveFile').mockImplementation(() => undefined);
  income.file.mockResolvedValue({ items: [commission], total: 1 });
  const user = show(ROUTES.income);
  expect(await screen.findByRole('columnheader', { name: 'Received in' })).toBeInTheDocument();
  await menu(user, 'INC-00001', 'Approve');
  expect(await screen.findByText(/₹500.00 into Cash · Counter 1/)).toBeVisible();
  await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Approve' }));
  await waitFor(() => expect(income.approve).toHaveBeenCalledWith('i1'));
  await menu(user, 'INC-00001', 'Delete');
  expect(await screen.findByText('If Counter 1 is still open, take ₹500.00 out of its drawer.')).toBeVisible();
  await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Cancel' }));

  await user.click(screen.getByRole('button', { name: 'New Income' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'New Income' }));
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('Choose where the money went')).toBeVisible();
  await user.type(dialog.getByRole('textbox', { name: /^Name/ }), 'Recharges');
  await user.type(dialog.getByRole('spinbutton', { name: /Amount/ }), '120');
  await choose(user, /Category/, 'Commission');
  await choose(user, /Received In/, 'Counter 1');
  expect(dialog.getByText('Put this cash into the register now.')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(income.add).toHaveBeenCalledWith(expect.objectContaining({ name: 'Recharges', sessionId: 's1', accountId: null }), expect.any(String)));
  expect(service.add).not.toHaveBeenCalled();
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await user.click(screen.getByRole('button', { name: 'Download' }));
  await user.click(screen.getByRole('menuitem', { name: 'Excel file' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith('Income 2026-12-28.xlsx', expect.any(Blob)));
});

it('needs its own right to approve income', async () => {
  permissions = ['expense.add', 'expense.approve', 'income.add'];
  income.options.mockResolvedValue(options);
  income.list.mockResolvedValue({ ...page, items: [expense({ number: 'INC-00002', status: 'pending' })], total: 1 });
  const user = show(ROUTES.income);
  await user.click(await screen.findByRole('button', { name: 'Actions for INC-00002' }));
  expect(screen.getByRole('menuitem', { name: 'Edit' })).toBeVisible();
  expect(screen.queryByRole('menuitem', { name: 'Approve' })).not.toBeInTheDocument();
});

it('keeps income categories apart', async () => {
  income.categories.mockResolvedValue([{ id: 'k1', name: 'Commission', description: '', active: true, stock: false, tax: false, records: 0 }]);
  show(ROUTES.incomeCategories);
  expect(await screen.findByRole('heading', { name: 'Income Categories' })).toBeVisible();
  expect(await screen.findByRole('row', { name: /Commission/ })).toHaveTextContent('Active');
  expect(service.categories).not.toHaveBeenCalled();
});
