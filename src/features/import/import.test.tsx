import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { ConfirmProvider } from '@/components/shared/confirm';
import { itemImport } from '@/features/inventory/data/item-import';
import { parseCsv, toCsv } from '@/utils/parse-csv';
import { ImportWizard } from './components/ImportWizard';
import { ImportHistoryPage } from './pages/ImportHistoryPage';
import { ImportResultPage } from './pages/ImportResultPage';
import { importService } from './services/import.service';
import type { ImportConfig, ImportJob, ImportModule } from './types/import.types';
import { checkRows, guessMapping, readNumber } from './utils/check-rows';
import { problemsCsv } from './utils/problems-csv';
import { fileProblem, readImportFile } from './utils/read-file';

vi.mock('./services/import.service');
const service = vi.mocked(importService);

/** Another module needs only this. */
const module: ImportModule = { id: 'customers', name: 'Customers', noun: 'customer', paths: { list: '/customers', start: '/import', history: '/history', result: '/history/:importId' } };
const customers: ImportConfig = {
  module, matchKey: 'phone',
  sections: [{ title: 'Customer Details', fields: [{ key: 'name', label: 'Customer Name', required: true, aliases: ['Name'] }, { key: 'phone', label: 'Phone', unique: true }, { key: 'group', label: 'Group', lookup: 'groups' }, { key: 'credit', label: 'Credit Limit', type: 'number', min: 0 }] }],
};
const csv = (text: string, name = 'people.csv') => new File([text], name, { type: 'text/csv' });

const job = (more: Partial<ImportJob> = {}): ImportJob => ({
  id: 'j1', module: 'customers', fileName: 'people.csv', status: 'done', createdAt: '2026-12-24T10:00:00Z', createdBy: 'Asha', duplicates: 'skip', decimal: '.',
  total: 4, processed: 4, added: 2, updated: 0, skipped: 1, failed: 1, leftOut: 3, canUndo: true, undone: null,
  fields: [{ key: 'name', label: 'Customer Name' }, { key: 'group', label: 'Group', choices: { g1: 'Regular' } }, { key: 'credit', label: 'Credit Limit' }],
  problems: [{ row: 3, kind: 'skipped', message: '1 is already in Retovix', values: { name: 'Asha' } }, { row: 5, kind: 'failed', message: 'Phone is not valid', values: { name: 'Ravi', group: 'g1', credit: 1.5 } }],
  ...more,
});

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  service.check.mockResolvedValue({ existing: [], newNames: {} });
  service.start.mockResolvedValue(job());
});

function show(page: ReactNode, path = '/import') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { unmount } = render(
    <QueryClientProvider client={client}><ConfirmProvider><MemoryRouter initialEntries={[path]}>
      <Routes><Route path="/import" element={page} /><Route path="/history/:importId" element={path === '/import' ? <p>Result of the import</p> : page} /><Route path="*" element={<p>Another page</p>} /></Routes>
    </MemoryRouter></ConfirmProvider></QueryClientProvider>,
  );
  return { user: userEvent.setup({ applyAccept: false }), unmount };
}
function start(config = customers) {
  const onClose = vi.fn();
  return { ...show(<ImportWizard config={config} onClose={onClose} />), onClose };
}

it('goes from the file to the records of any module', async () => {
  const { user } = start();
  expect(screen.getByRole('heading', { name: 'Customers - Select File' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  await user.click(screen.getByRole('radio', { name: /Overwrite customers/ }));
  await user.upload(screen.getByLabelText('Choose File'), csv('Name,Phone,Limit,City\nAsha,1,"1,500.50",Chennai\n\nRavi,1,5,Salem\n,3,5,\nAsha,1,"1,500.50",Madurai\nMeena,4,abc,\n'));
  await user.click(screen.getByRole('button', { name: 'Next' }));

  expect(await screen.findByRole('heading', { name: 'Map Fields' })).toHaveFocus();
  expect(screen.getByText('people.csv')).toBeVisible();
  expect(screen.getByRole('combobox', { name: /Customer Name/ })).toHaveTextContent('Name');
  await user.click(screen.getByRole('combobox', { name: /Credit Limit/ }));
  await user.click(await screen.findByRole('option', { name: 'Limit' }));
  expect(screen.getByText('1,500.50')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Next' }));

  expect(await screen.findByRole('heading', { name: 'Preview' })).toBeVisible();
  expect(screen.getByText(/1 of 5 rows can be imported/)).toBeVisible();
  for (const text of ['Phone 1 is already in row 2', 'Customer Name is missing', 'Same as row 2', 'Credit Limit: "abc" is not a number like 1234567.89']) expect(screen.getByText(text)).toBeVisible();
  // The empty row 3 counts, as in the spreadsheet.
  expect(within(screen.getByText('Phone 1 is already in row 2').closest('tr') as HTMLElement).getByText('4')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'View details: Unmapped Fields' }));
  expect(screen.getByText('City')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Import' }));
  expect(await screen.findByText('Result of the import')).toBeVisible();
  expect(service.start.mock.calls[0]?.[0]).toMatchObject({ module: 'customers', fileName: 'people.csv', leftOut: 4, records: [{ row: 2, values: { name: 'Asha', phone: '1', credit: 1500.5 } }], duplicates: 'overwrite' });
});

it('needs the columns with a star, and keeps the choices when asked', async () => {
  const first = start();
  await first.user.upload(screen.getByLabelText('Choose File'), csv('Who,Phone\nAsha,1'));
  await first.user.click(screen.getByRole('button', { name: 'Next' }));
  await screen.findByRole('heading', { name: 'Map Fields' });
  await first.user.click(screen.getByRole('button', { name: 'Next' }));
  expect(await screen.findByText('Choose the column with the customer name')).toBeVisible();
  await first.user.click(screen.getByRole('combobox', { name: /Customer Name/ }));
  await first.user.click(await screen.findByRole('option', { name: 'Who' }));
  await first.user.click(screen.getByRole('checkbox', { name: /Save these choices/ }));
  await first.user.click(screen.getByRole('button', { name: 'Next' }));
  expect(await screen.findByText('The row can be imported.')).toBeVisible();
  await first.user.click(screen.getByRole('button', { name: 'Previous' }));
  expect(await screen.findByRole('combobox', { name: /Customer Name/ })).toHaveTextContent('Who');
  first.unmount();

  const second = start();
  await second.user.upload(screen.getByLabelText('Choose File'), csv('Phone,Who\n2,Ravi'));
  await second.user.click(screen.getByRole('button', { name: 'Next' }));
  expect(await screen.findByRole('combobox', { name: /Customer Name/ })).toHaveTextContent('Who');
});

it('says what is wrong with a file, and asks before stopping', async () => {
  const { user, onClose } = start();
  await user.upload(screen.getByLabelText('Choose File'), csv('x', 'old.xls'));
  expect(await screen.findByText(/Save it as \.xlsx/)).toBeVisible();
  await user.upload(screen.getByLabelText('Choose File'), csv('Name,Phone'));
  await user.click(screen.getByRole('button', { name: 'Next' }));
  expect(await screen.findByText('The file has headings but no rows below them.')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(onClose).not.toHaveBeenCalled();
  await user.click(await screen.findByRole('button', { name: 'Stop' }));
  await waitFor(() => expect(onClose).toHaveBeenCalled());
});

it('reads encodings, quotes and tabs', async () => {
  const western = new File([new Uint8Array([78, 97, 109, 101, 10, 67, 97, 102, 0xe9])], 'a.csv');
  await expect(readImportFile(western, 'utf-8')).rejects.toThrow(/character encoding/);
  expect((await readImportFile(western, 'windows-1252')).rows).toEqual([{ row: 2, cells: ['Café'] }]);
  await expect(readImportFile(new File(['no zip'], 'a.xlsx'), 'utf-8')).rejects.toThrow(/cannot be opened/);
  expect(await readImportFile(csv('a\t\n1\t2', 'a.tsv'), 'utf-8')).toEqual({ headings: ['a', 'Column 2'], rows: [{ row: 2, cells: ['1', '2'] }] });
  await expect(readImportFile(csv(`a\n${'1\n'.repeat(20_001)}`), 'utf-8')).rejects.toThrow(/20,001 rows/);
  expect(fileProblem(csv(''))).toBe('The file is empty.');
  const rows = [['a "b"', 'x,y', 'line 1\nline 2'], ['1', '', '3']];
  expect(parseCsv(toCsv(rows))).toEqual(rows);
});

it('reads numbers only in the chosen format', () => {
  expect(['1234.5', '12,34,567.89', '1,234', '₹ 99', '-2', 7].map((text) => readNumber(text, '.'))).toEqual([1234.5, 1234567.89, 1234, 99, -2, 7]);
  // In the other format these would silently become 15 and 1.234.
  expect(['1,5', '1.234,56', '', 'abc', '1.2.3'].map((text) => readNumber(text, '.'))).toEqual([undefined, undefined, undefined, undefined, undefined]);
  expect(['1,5', '1.234,56', 1.5].map((value) => readNumber(value, ','))).toEqual([1.5, 1234.56, 1.5]);
  expect(readNumber('1.5', ',')).toBeUndefined();
});

it('checks items like the New Item form', () => {
  const config = itemImport([{ id: 'r5', name: 'GST 5%', ratePercent: 5, active: true, isDefault: true }]);
  const headings = ['Product Name', 'UOM', 'Rate', 'MRP', 'GST', 'HSN', 'Barcode', 'Type', 'Sellable'];
  const mapping = guessMapping(config, headings);
  const rows = [
    ['Rice', 'Nos', '10', '12', '5', '1006', '12345678', '', ''], ['Oil', '', '10', '', '', '', '', '', ''], ['Soap', 'pcs', '', '', '', '', '', '', ''],
    ['Salt', 'pcs', '20', '10', '', '', '', '', ''], ['Tea', 'tin', '1', '', '7%', '12', '99', '', 'maybe'], ['Repair', '', '100', '', '', '', '', 'Service', 'yes'],
  ].map((cells, i) => ({ row: i + 2, cells }));
  const checked = checkRows(config, { headings, rows }, mapping, '.');
  expect(checked[0]).toMatchObject({ problems: [], record: { name: 'Rice', unit: 'piece', sellingPrice: 10, taxRateId: 'r5', hsnCode: '1006', ean: '12345678' } });
  expect(checked.slice(1, 4).map(({ problems }) => problems)).toEqual([['Enter the unit of the item'], ['Enter the selling price of the item'], ['The selling price cannot be higher than the MRP']]);
  expect(checked[4]?.problems).toHaveLength(4);
  expect(checked[5]).toMatchObject({ problems: [], record: { kind: 'service', forSale: true } });
  // The sample file has to pass its own check.
  const fields = config.sections.flatMap((section) => section.fields);
  const sample = { headings: fields.map((f) => f.label), rows: [fields.map((f) => f.sample ?? ''), ...(config.samples ?? []).map((row) => fields.map((f) => row[f.key] ?? ''))].map((cells, i) => ({ row: i + 2, cells })) };
  expect(checkRows(config, sample, guessMapping(config, sample.headings), '.').flatMap(({ problems }) => problems)).toEqual([]);
  expect(itemImport(null).sections[1]?.fields.some(({ key }) => key === 'taxRateId')).toBe(false);
});

it('shows what exists already and asks before it creates new names', async () => {
  service.check.mockResolvedValue({ existing: ['P1'], newNames: { group: ['Gold'] } });
  const { user } = start();
  await user.upload(screen.getByLabelText('Choose File'), csv('Name,Phone,Group\nAsha,p1,Gold\nRavi,p2,gold'));
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await user.click(await screen.findByRole('button', { name: 'Next' }));
  expect(await screen.findByText(/1 of 2 rows can be imported/)).toBeVisible();
  expect(service.check).toHaveBeenCalledWith('customers', ['p1', 'p2'], { group: ['Gold'] });
  expect(screen.getByRole('button', { name: 'View details: Already in Retovix, will be skipped' })).toBeEnabled();
  await user.click(screen.getByRole('checkbox', { name: /Create 1 new group/ }));
  // The import can fail: the person stays here, and the same id is used again.
  service.start.mockRejectedValueOnce(new Error('x'));
  await user.click(screen.getByRole('button', { name: 'Import' }));
  await waitFor(() => expect(service.start).toHaveBeenCalledTimes(1));
  await user.click(await screen.findByRole('button', { name: 'Import' }));
  expect(await screen.findByText('Result of the import')).toBeVisible();
  expect(service.start.mock.calls[1]?.[0]).toMatchObject({ createNames: [], records: [{ row: 2 }, { row: 3 }] });
  expect(service.start.mock.calls[1]?.[1]).toBe(service.start.mock.calls[0]?.[1]);
});

it('follows an import to its result and can undo it', async () => {
  service.get.mockResolvedValueOnce(job({ status: 'running', processed: 2 })).mockResolvedValue(job());
  service.undo.mockResolvedValue(job({ canUndo: false, undone: { at: '2026-12-24T11:00:00Z', removed: 1, kept: 1 } }));
  const { user } = show(<ImportResultPage module={module} />, '/history/j1');
  expect(await screen.findByRole('progressbar', { name: 'Importing customers' })).toHaveAttribute('aria-valuenow', '50');
  expect(await screen.findByText('Phone is not valid', {}, { timeout: 4000 })).toBeVisible();
  expect(screen.getByText(/3 more rows were left out/)).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Undo import' }));
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Undo import' }));
  expect(await screen.findByText(/1 customer removed\. 1 customer stayed/)).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Undo import' })).not.toBeInTheDocument();
});

it('writes the rows that failed so that they can be imported again', () => {
  expect(parseCsv(problemsCsv(job({ decimal: ',' })))).toEqual([['Customer Name', 'Group', 'Credit Limit', 'Problem'], ['Asha', '', '', '1 is already in Retovix'], ['Ravi', 'Regular', '1,5', 'Phone is not valid']]);
  expect(toCsv([['=1+1', '-5', '+91 98765', '-cmd', -3]])).toBe("'=1+1,-5,+91 98765,'-cmd,-3");
});

it('lists the imports page by page', async () => {
  service.list.mockResolvedValueOnce({ items: [job()], total: 2 }).mockResolvedValueOnce({ items: [job({ id: 'j2', fileName: 'old.csv' })], total: 2 });
  const { user } = show(<ImportHistoryPage module={module} />);
  expect(await screen.findByRole('link', { name: 'people.csv' })).toHaveAttribute('href', '/history/j1');
  await user.click(screen.getByRole('button', { name: 'Show more' }));
  expect(await screen.findByRole('link', { name: 'old.csv' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
});

it('checks the variants of an item together', () => {
  const config = itemImport(null);
  const headings = ['Item Name', 'Unit', 'Selling Price', 'Attribute 1', 'Option 1', 'SKU'];
  const rows = [['Shirt', 'pcs', '10', 'Size', 'S', 'a'], ['shirt', 'pcs', '12', 'Size', 'M', 'b'], ['Shirt', 'pcs', '10', 'Size', 's', 'c'], ['Shirt', 'box', '10', 'Size', 'L', 'd'], ['Shirt', 'pcs', '10', 'Size', '', 'e'], ['Shirt', 'pcs', '9', '', '', 'f']]
    .map((cells, i) => ({ row: i + 2, cells }));
  expect(checkRows(config, { headings, rows }, guessMapping(config, headings), '.').map(({ problems }) => problems[0])).toEqual([
    undefined, undefined, 'The same variant is already in row 2', 'Unit is not the same as in row 2, which is a variant of the same item',
    'Attribute 1 needs both a name, such as Size, and an option, such as Small', undefined,
  ]);
});
