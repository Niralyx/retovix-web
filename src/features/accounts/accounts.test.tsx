import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { ApiError } from '@/services/api-error';
import { AccountsPage } from './pages/AccountsPage';
import { accountsService, type Account, type Accounts } from './services/accounts.service';

vi.setConfig({ testTimeout: 30_000 });
const account = (changes: Partial<Account>): Account => ({ id: 'a1', name: 'Cash', kind: 'cash', last4: '', openingBalance: 1000, openedOn: '2026-12-01', moneyIn: 31, moneyOut: 51, balance: 980, active: true, used: true, ...changes });
const ready: Accounts = {
  today: '2026-12-28', startDate: '2026-12-01', sales: { from: '2026-12-01', cash: 'a1', upi: 'a2', card: 'a2' }, total: 21_130,
  accounts: [account({}), account({ id: 'a2', name: 'HDFC Bank', kind: 'bank', last4: '4821', openingBalance: 20_000, moneyIn: 150, moneyOut: 0, balance: 20_150 }), account({ id: 'a3', name: 'Paytm', kind: 'upi', openingBalance: 0, moneyIn: 0, moneyOut: 0, balance: 0, used: false })],
};
const service = vi.mocked(accountsService);
vi.mock('./services/accounts.service', () => ({ accountsService: Object.fromEntries(['list', 'start', 'add', 'update', 'setActive', 'remove', 'setStartDate', 'setSales'].map((name) => [name, vi.fn()])) }));
beforeEach(() => {
  vi.clearAllMocks();
  for (const answer of Object.values(service)) answer.mockResolvedValue(ready);
});

function show() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ConfirmProvider><MemoryRouter><AccountsPage /></MemoryRouter></ConfirmProvider>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

it('asks for the start balances on the first visit, then shows the accounts', async () => {
  service.list.mockResolvedValue({ today: '2026-12-28', startDate: null, sales: null, accounts: [], total: 0 });
  const user = show();
  await user.click(await screen.findByRole('button', { name: 'Start Accounts' }));
  expect(await screen.findByText('Enter the cash, or 0')).toBeVisible();
  expect(service.start).not.toHaveBeenCalled();
  await user.type(screen.getByRole('spinbutton', { name: /Cash in Hand/ }), '1000');
  await user.type(screen.getByRole('textbox', { name: /Bank Name/ }), 'HDFC Bank');
  await user.type(screen.getByRole('textbox', { name: /Last 4 Digits/ }), '4821');
  await user.type(screen.getByRole('spinbutton', { name: /Bank Balance/ }), '-250.5');
  await user.click(screen.getByRole('button', { name: 'Start Accounts' }));
  await waitFor(() => expect(service.start).toHaveBeenCalledWith({ startDate: '2026-12-28', cashBalance: 1000, bankName: 'HDFC Bank', bankLast4: '4821', bankBalance: -250.5 }));
  expect(await screen.findByRole('row', { name: /HDFC Bank/ })).toHaveTextContent('Bank ··4821 · Gets UPI and Card sales');
  expect(screen.getByRole('row', { name: /^Total/ })).toHaveTextContent('₹21,130.00');
});

it('adds an account, and shows the answer of the server below the field', async () => {
  service.add.mockRejectedValueOnce(new ApiError('Check the marked fields.', { kind: 'http', status: 400, fieldErrors: { name: 'Another account has this name' } }));
  const user = show();
  await user.click(await screen.findByRole('button', { name: 'New Account' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'New Account' }));
  await user.click(dialog.getByRole('radio', { name: 'Card machine' }));
  await user.type(dialog.getByRole('textbox', { name: /Name/ }), 'Pine Labs');
  await user.type(dialog.getByRole('spinbutton', { name: /Start Balance/ }), '0');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('Another account has this name')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.add).toHaveBeenLastCalledWith({ kind: 'card', name: 'Pine Labs', last4: '', openingBalance: 0, openedOn: '2026-12-28' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

it('changes where UPI goes, with only the accounts that fit', async () => {
  const user = show();
  await user.click(await screen.findByRole('button', { name: 'More' }));
  await user.click(screen.getByRole('menuitem', { name: 'Where Sales Go' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Where Sales Go' }));
  await user.click(dialog.getByRole('combobox', { name: /UPI payments go to/ }));
  expect((await screen.findAllByRole('option')).map(({ textContent }) => textContent)).toEqual(['HDFC Bank ··4821', 'Paytm']);
  await user.click(screen.getByRole('option', { name: 'Paytm' }));
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.setSales).toHaveBeenCalledWith({ from: '2026-12-28', cash: 'a1', upi: 'a3', card: 'a2' }));
});

it('deletes only an account that was never used', async () => {
  const user = show();
  const row = async (name: RegExp) => within(await screen.findByRole('row', { name })).getByRole('button');
  await user.click(await row(/HDFC Bank/));
  expect(screen.getAllByRole('menuitem').map(({ textContent }) => textContent)).toEqual(['Statement', 'Edit']);
  await user.keyboard('{Escape}');
  await user.click(await row(/Paytm/));
  await user.click(screen.getByRole('menuitem', { name: 'Delete' }));
  await user.click(within(await screen.findByRole('alertdialog', { name: 'Delete Paytm?' })).getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(service.remove).toHaveBeenCalledWith('a3'));
});
