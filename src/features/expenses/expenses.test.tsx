import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { ROUTES } from '@/config/routes';
import { ApiError } from '@/services/api-error';
import * as dom from '@/utils/dom';
import { ExpenseCategoriesPage } from './pages/ExpenseCategoriesPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { expensesService, type Expense, type ExpenseOptions } from './services/expenses.service';

vi.setConfig({ testTimeout: 30_000 });
const expense = (changes: Partial<Expense> = {}): Expense => ({
  id: 'e1', number: 'EXP-00001', date: '2026-12-20', name: 'Shop rent', note: 'December', categoryId: 'c1', category: 'Rent', stock: false, amount: 25_000, branchId: 'b1', branch: 'Main', accountId: 'a2', account: 'HDFC Bank', sessionId: null, register: '',
  status: 'approved', createdBy: 'Prakash', createdAt: '2026-12-20T05:00:00.000Z', approvedBy: 'Lakshmi', approvedAt: '2026-12-21T05:00:00.000Z', reversal: null, ...changes,
});
const tea = expense({ id: 'e2', number: 'EXP-00002', name: 'Tea', note: '', category: 'Tea and Snacks', categoryId: 'c2', amount: 40, accountId: 'a1', account: 'Cash', sessionId: 's1', register: 'Counter 1', status: 'pending', approvedBy: '', approvedAt: null });
const options: ExpenseOptions = {
  ready: true, today: '2026-12-28', stores: [{ id: 'b1', name: 'Main' }], registers: [{ sessionId: 's1', name: 'Counter 1', branchId: 'b1', branch: 'Main' }],
  categories: [{ id: 'c1', name: 'Rent', stock: false, active: true }, { id: 'c2', name: 'Tea and Snacks', stock: false, active: true }, { id: 'c3', name: 'Old', stock: false, active: false }, { id: 'c4', name: 'Stock Purchase', stock: true, active: true }],
  accounts: [{ id: 'a1', name: 'Cash', kind: 'cash', last4: '', openedOn: '2026-12-01' }, { id: 'a2', name: 'HDFC Bank', kind: 'bank', last4: '4821', openedOn: '2026-12-01' }],
};
const page = { items: [tea, expense()], total: 2, page: 1, pageSize: 25, approvedAmount: 25_000, pendingAmount: 40 };
let permissions = ['expense.add', 'expense.approve', 'account.manage'];
vi.mock('@/features/auth', () => ({ usePermission: () => ({ can: (one: string) => permissions.includes(one) }) }));
const service = vi.mocked(expensesService);
vi.mock('./services/expenses.service', () => ({
  expensesService: Object.fromEntries(['options', 'list', 'file', 'one', 'add', 'update', 'approve', 'reverse', 'remove', 'categories', 'addCategory', 'updateCategory', 'removeCategory'].map((name) => [name, vi.fn()])),
}));
beforeEach(() => {
  vi.clearAllMocks();
  permissions = ['expense.add', 'expense.approve', 'account.manage'];
  service.options.mockResolvedValue(options);
  service.list.mockResolvedValue(page);
  service.file.mockResolvedValue(page);
  service.one.mockImplementation((id) => Promise.resolve(id === 'e2' ? tea : expense()));
  for (const change of [service.add, service.update, service.approve, service.reverse]) change.mockResolvedValue(expense());
  service.categories.mockResolvedValue([{ id: 'c1', name: 'Rent', description: 'Shop', active: true, stock: false, records: 3 }, { id: 'c5', name: 'Pooja', description: '', active: true, stock: false, records: 0 }, { id: 'c4', name: 'Stock Purchase', description: 'Goods that you buy to sell', active: true, stock: true, records: 0 }]);
});

function show(path: string = ROUTES.expenses) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ConfirmProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes><Route path={ROUTES.expenses} element={<ExpensesPage />} /><Route path={ROUTES.expense} element={<ExpensesPage />} /><Route path={ROUTES.expenseCategories} element={<ExpenseCategoriesPage />} /></Routes>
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
