import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { ROUTES } from '@/config/routes';
import { accountsService, type Account, type Accounts } from '@/features/accounts/services/accounts.service';
import { ApiError } from '@/services/api-error';
import * as dom from '@/utils/dom';
import { TransfersPage } from './pages/TransfersPage';
import { moneyTransfersService, type Transfer } from './services/money-transfers.service';

vi.setConfig({ testTimeout: 30_000 });
const account = (changes: Partial<Account>): Account => ({ id: 'a1', name: 'Cash', kind: 'cash', last4: '', openingBalance: 1000, openedOn: '2026-12-01', moneyIn: 0, moneyOut: 0, balance: 1000, active: true, used: true, ...changes });
const accounts: Accounts = {
  today: '2026-12-28', startDate: '2026-12-01', sales: { from: '2026-12-01', cash: 'a1', upi: 'a2', card: 'a2' }, total: 21_000,
  accounts: [account({}), account({ id: 'a2', name: 'HDFC Bank', kind: 'bank', last4: '4821', balance: 20_000 }), account({ id: 'a3', name: 'Old Bank', kind: 'bank', active: false })],
};
const transfer = (changes: Partial<Transfer> = {}): Transfer => ({
  id: 't1', number: 'TRF-00001', kind: 'transfer', date: '2026-12-28', amount: 600, from: 'Cash', to: 'HDFC Bank', register: 'Counter 1', registerSide: 'from', note: 'Slip 44', createdBy: 'Lakshmi', createdAt: '2026-12-28T05:00:00.000Z', reversal: null, ...changes,
});
const page = {
  items: [transfer(), transfer({ id: 't2', number: 'TRF-00002', kind: 'owner_in', from: '', register: '', registerSide: null, amount: 5000, reversal: { at: '2026-12-28T06:00:00.000Z', by: 'Lakshmi', reason: 'Wrong bank' } })],
  total: 2, page: 1, pageSize: 25, ownerIn: 0, ownerOut: 250.5,
};
const service = vi.mocked(moneyTransfersService);
vi.mock('./services/money-transfers.service', () => ({ moneyTransfersService: Object.fromEntries(['registers', 'list', 'file', 'one', 'add', 'reverse'].map((name) => [name, vi.fn()])) }));
vi.mock('@/features/accounts/services/accounts.service', () => ({ accountsService: { list: vi.fn() } }));
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(accountsService.list).mockResolvedValue(accounts);
  service.registers.mockResolvedValue([{ sessionId: 's1', name: 'Counter 1', branch: 'Main' }]);
  service.list.mockResolvedValue(page);
  service.file.mockResolvedValue(page);
  for (const answer of [service.one, service.add, service.reverse]) answer.mockResolvedValue(transfer());
});

function show(path: string = ROUTES.transfers) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ConfirmProvider>
        <MemoryRouter initialEntries={[path]}><Routes><Route path={ROUTES.transfers} element={<TransfersPage />} /><Route path={ROUTES.transfer} element={<TransfersPage />} /></Routes></MemoryRouter>
      </ConfirmProvider>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}
type User = ReturnType<typeof show>;
const choose = async (user: User, field: RegExp, option: RegExp) => {
  await user.click(screen.getByRole('combobox', { name: field }));
  await user.click(await screen.findByRole('option', { name: option }));
};
const optionsOf = async (user: User, field: RegExp) => {
  await user.click(screen.getByRole('combobox', { name: field }));
  const names = (await screen.findAllByRole('option')).map(({ textContent }) => textContent);
  await user.keyboard('{Escape}');
  return names;
};

it('lists transfers, filters them, and opens one beside the list', async () => {
  const user = show();
  expect(await screen.findByRole('row', { name: /Cash · Counter 1 to HDFC Bank/ })).toHaveTextContent('₹600.00');
  expect(screen.getByRole('row', { name: /Owner to HDFC Bank/ })).toHaveTextContent('Reversed');
  expect(screen.queryByRole('button', { name: 'Actions for TRF-00002' })).not.toBeInTheDocument();
  expect(screen.getByText('Owner took out').parentElement).toHaveTextContent('₹250.50');
  await choose(user, /Kind/, /Owner puts in/);
  await choose(user, /Account/, /Old Bank/);
  await waitFor(() => expect(service.list).toHaveBeenLastCalledWith({ search: '', page: 1, kind: 'owner_in', accountId: 'a3' }, expect.anything()));
  await user.click(screen.getByRole('button', { name: 'Clear' }));
  await waitFor(() => expect(service.list).toHaveBeenLastCalledWith({ search: '', page: 1 }, expect.anything()));
  await user.click(screen.getByRole('link', { name: /Cash · Counter 1/ }));
  expect(await within(await screen.findByRole('region', { name: 'Details of the transfer' })).findByText('Slip 44')).toBeVisible();
});

it('moves money from one account to another, with the answer of the server below the field', async () => {
  service.add.mockRejectedValueOnce(new ApiError('Check the marked fields.', { kind: 'http', status: 400, fieldErrors: { date: 'HDFC Bank begins later' } }));
  const user = show(`${ROUTES.transfers}?new=1`);
  const dialog = within(await screen.findByRole('dialog', { name: 'New Transfer' }));
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findAllByText('Choose an account', { selector: '[role=alert], p, span' })).not.toHaveLength(0);
  expect(service.add).not.toHaveBeenCalled();
  await choose(user, /From/, /^Cash/);
  // Without the same account, and without the one that is not used any more.
  expect(await optionsOf(user, /^To/)).toEqual([expect.stringMatching(/HDFC Bank ··4821.*20,000/), expect.stringMatching(/Counter 1/)]);
  await choose(user, /^To/, /HDFC Bank/);
  await user.type(dialog.getByRole('spinbutton', { name: /Amount/ }), '600');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('HDFC Bank begins later')).toBeVisible();
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(service.add).toHaveBeenLastCalledWith({ kind: 'transfer', date: '2026-12-28', amount: 600, fromId: 'a1', toId: 'a2', sessionId: null, note: '' }, expect.any(String));
  // The same number of the request, so it cannot be saved twice.
  expect(service.add.mock.calls[0]?.[1]).toBe(service.add.mock.calls[1]?.[1]);
});

it('takes cash for the owner out of an open register, today', async () => {
  const user = show(`${ROUTES.transfers}?new=1`);
  const dialog = within(await screen.findByRole('dialog', { name: 'New Transfer' }));
  await user.click(dialog.getByRole('radio', { name: 'Take out' }));
  expect(dialog.getByText(/It is not an expense/)).toBeVisible();
  expect(dialog.queryByRole('combobox', { name: /^To/ })).not.toBeInTheDocument();
  await choose(user, /From/, /Counter 1/);
  expect(dialog.getByText('Take this cash out of the register now.')).toBeVisible();
  expect(dialog.queryByText('Date')).not.toBeInTheDocument();
  await user.type(dialog.getByRole('spinbutton', { name: /Amount/ }), '200');
  await user.type(dialog.getByRole('textbox', { name: /Description/ }), ' Home ');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.add).toHaveBeenCalledWith({ kind: 'owner_out', date: '2026-12-28', amount: 200, fromId: null, toId: null, sessionId: 's1', note: 'Home' }, expect.any(String)));
});

it('reverses a transfer with a reason, and makes a file', async () => {
  const save = vi.spyOn(dom, 'saveFile').mockImplementation(() => undefined);
  const user = show();
  await user.click(await screen.findByRole('button', { name: 'Actions for TRF-00001' }));
  await user.click(screen.getByRole('menuitem', { name: 'Reverse' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Reverse TRF-00001?' }));
  expect(dialog.getByText(/goes back from HDFC Bank to Cash · Counter 1 today.*put this cash back into its drawer/)).toBeVisible();
  await user.type(dialog.getByRole('textbox', { name: /Reason/ }), 'Mistake');
  await user.click(dialog.getByRole('button', { name: 'Reverse Transfer' }));
  await waitFor(() => expect(service.reverse).toHaveBeenCalledWith('t1', 'Mistake'));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await user.click(screen.getByRole('button', { name: 'Download' }));
  await user.click(screen.getByRole('menuitem', { name: 'Excel file' }));
  await waitFor(() => expect(save).toHaveBeenCalledWith('Money transfers 2026-12-28.xlsx', expect.any(Blob)));
});

it('asks for the accounts first', async () => {
  vi.mocked(accountsService.list).mockResolvedValue({ ...accounts, startDate: null, sales: null, accounts: [] });
  service.list.mockResolvedValue({ ...page, items: [], total: 0 });
  show();
  expect(await screen.findByText('Accounts come first')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'New Transfer' })).not.toBeInTheDocument();
});
