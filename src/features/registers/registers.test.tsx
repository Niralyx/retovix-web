import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { ROUTES } from '@/config/routes';
import { ApiError } from '@/services/api-error';
import { openShop } from '@/test/open-shop';
import { RegistersPage } from './pages/RegistersPage';
import { SessionsPage } from './pages/SessionsPage';
import { registersService, type Register, type Session } from './services/registers.service';

vi.setConfig({ testTimeout: 30_000 });
vi.mock('./services/registers.service');
const service = vi.mocked(registersService);

const branches = [{ id: 'b1', name: 'Main' }];
const register = (changes: Partial<Register> = {}): Register => ({ id: 'r1', name: 'Counter 1', code: 'C1', branchId: 'b1', branch: 'Main', storeClosed: false, active: true, used: false, session: null, ...changes });
const open: Session = {
  id: 's1', registerId: 'r1', register: 'Counter 1', branch: 'Main', status: 'open', openedAt: '2026-12-25T06:00:00Z', openedBy: 'Asha', openingCash: 500, closedAt: null, closedBy: '', expectedCash: null, countedCash: null, difference: null, moves: [], note: '', salesCount: 3, cancelledCount: 0, cashSales: null, returnsCount: 0, cashRefunds: null, closing: null,
};
const closed: Session = { ...open, status: 'closed', closedAt: '2026-12-25T15:00:00Z', closedBy: 'Asha', expectedCash: 550, countedCash: 540, difference: -10, cashSales: 0, cashRefunds: 0, cancelledCount: 1, closing: { payments: [{ method: 'card', received: 90, refunded: 0, net: 90 }, { method: 'upi', received: 60, refunded: 45, net: 15 }], total: 105, discounts: 12, cancelled: 175 }, moves: [{ type: 'in', amount: 50, reason: 'Change', at: '2026-12-25T07:00:00Z', by: 'Asha' }] };

beforeEach(() => {
  vi.resetAllMocks();
  openShop();
  service.list.mockResolvedValue({ registers: [register()], branches });
  service.session.mockResolvedValue(open);
  service.sessions.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 25 });
});

function show(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}><ConfirmProvider><MemoryRouter initialEntries={[path]}>
      <Routes><Route path={ROUTES.registers} element={<RegistersPage />} /><Route path={ROUTES.sessions} element={<SessionsPage />} /><Route path={ROUTES.session} element={<SessionsPage />} /><Route path={ROUTES.posSession} element={<Link to="/channels/sessions/s1">Billing screen</Link>} /></Routes>
    </MemoryRouter></ConfirmProvider></QueryClientProvider>,
  );
  return userEvent.setup();
}

it('adds the first register from the checklist', async () => {
  service.list.mockResolvedValue({ registers: [], branches });
  service.add.mockRejectedValueOnce(new ApiError('Check the marked fields.', { kind: 'http', status: 400, fieldErrors: { code: 'Another register of this store has this code' } })).mockResolvedValueOnce({ registers: [register()], branches });
  const user = show(`${ROUTES.registers}?new=1`);
  const dialog = within(await screen.findByRole('dialog', { name: 'New Register' }));
  // One store: there is nothing to choose.
  expect(dialog.queryByRole('combobox')).toBeNull();
  expect(dialog.getByRole('textbox', { name: /Register Code/ })).toHaveValue('C1');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('Enter the register name')).toBeVisible();
  await user.type(dialog.getByRole('textbox', { name: /Register Name/ }), 'Counter 1');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  expect(await dialog.findByText('Another register of this store has this code')).toBeVisible();
  await user.clear(dialog.getByRole('textbox', { name: /Register Code/ }));
  await user.type(dialog.getByRole('textbox', { name: /Register Code/ }), 'a1');
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(service.add).toHaveBeenLastCalledWith({ name: 'Counter 1', code: 'A1', branchId: 'b1', active: true });
});

it('changes and deletes a register, but not a used one', async () => {
  service.list.mockResolvedValue({ registers: [register(), register({ id: 'r2', name: 'Express', code: 'C2', used: true, session: { id: 's1', openedAt: open.openedAt, openedBy: 'Asha' } }), register({ id: 'r3', name: 'Old', code: 'C3', active: false })], branches });
  service.remove.mockResolvedValue({ registers: [], branches });
  service.update.mockResolvedValue({ registers: [], branches });
  const user = show(ROUTES.registers);
  expect(await screen.findByRole('link', { name: 'Billing on Express' })).toHaveAttribute('href', '/pos/s1');
  // The open one and the inactive one cannot be opened.
  expect(screen.getAllByRole('button', { name: /^Open / })).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: /Express/ }));
  expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeVisible();
  expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBeNull();
  await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
  const dialog = within(await screen.findByRole('dialog', { name: 'Edit Register' }));
  await user.click(dialog.getByRole('checkbox', { name: /Active/ }));
  await user.click(dialog.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.update).toHaveBeenCalledWith('r2', { name: 'Express', code: 'C2', branchId: 'b1', active: false }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await user.click(screen.getByRole('button', { name: /^(?!Open).*Counter 1/ }));
  await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
  await user.click(await screen.findByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(service.remove).toHaveBeenCalledWith('r1'));
});

it('opens a register, moves cash and closes it without telling what is expected', async () => {
  service.open.mockResolvedValue(open);
  service.moveCash.mockResolvedValue(open);
  const user = show(ROUTES.registers);
  await user.click(await screen.findByRole('button', { name: 'Open Counter 1' }));
  await user.click(await screen.findByRole('button', { name: 'Open Register' }));
  expect(await screen.findByText('Enter the cash in the drawer, or 0')).toBeVisible();
  await user.type(screen.getByRole('spinbutton', { name: /Opening Cash/ }), '500');
  await user.click(screen.getByRole('button', { name: 'Open Register' }));
  await user.click(await screen.findByRole('link', { name: 'Billing screen' }));
  expect(await screen.findByRole('heading', { name: 'Counter 1' })).toBeVisible();
  expect(service.open).toHaveBeenCalledWith('r1', 500);
  for (const text of ['Expected cash', 'Payments', 'Print Closing']) expect(screen.queryByText(text)).toBeNull();

  await user.click(screen.getByRole('button', { name: 'Cash Out' }));
  const move = within(await screen.findByRole('dialog', { name: 'Cash Out' }));
  await user.type(move.getByRole('spinbutton', { name: /Amount/ }), '20');
  await user.click(move.getByRole('button', { name: 'Save' }));
  expect(await move.findByText('Write down the reason')).toBeVisible();
  await user.type(move.getByRole('textbox', { name: /Reason/ }), 'Tea');
  await user.click(move.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(service.moveCash).toHaveBeenCalledWith('s1', { type: 'out', amount: 20, reason: 'Tea' }, expect.any(String)));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

  service.close.mockImplementation(() => {
    service.session.mockResolvedValue(closed);
    return Promise.resolve(closed);
  });
  await user.click(screen.getByRole('button', { name: 'Close Register' }));
  const close = within(await screen.findByRole('dialog', { name: 'Close Counter 1' }));
  await user.type(close.getByRole('spinbutton', { name: /Counted Cash/ }), '540');
  await user.click(close.getByRole('button', { name: 'Close Register' }));
  expect(await screen.findByText('₹10.00 missing')).toBeVisible();
  const pane = within(screen.getByRole('region', { name: 'Details of the session' }));
  for (const text of ['₹550.00', '₹540.00', '+₹50.00', '₹90.00', '₹15.00', '₹60.00 received, ₹45.00 paid back', '₹105.00', '1 (₹175.00)', '₹12.00']) expect(pane.getByText(text)).toBeVisible();
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
  await user.click(screen.getByRole('button', { name: 'Print Closing' }));
  expect(print).toHaveBeenCalledOnce();
  const paper = document.querySelector('.print-area');
  for (const text of ['Siva Mart', 'Register closing', 'UPI₹15.00', 'Total₹105.00', 'Cancelled bills1 (₹175.00)', 'Counted cash₹540.00']) expect(paper).toHaveTextContent(text);
  expect(service.close).toHaveBeenCalledWith('s1', { countedCash: 540, note: '' });
  expect(screen.queryByRole('button', { name: 'Close Register' })).toBeNull();
});

it('lists sessions by their state', async () => {
  service.sessions.mockResolvedValue({ items: [open, { ...closed, id: 's2', difference: 0 }], total: 2, page: 1, pageSize: 25 });
  const user = show(ROUTES.sessions);
  expect(await screen.findByText('No difference')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Show: All Sessions' }));
  await user.click(await screen.findByRole('menuitem', { name: 'Open Sessions' }));
  await waitFor(() => expect(service.sessions).toHaveBeenLastCalledWith({ status: 'open', page: 1 }, expect.anything()));
});
