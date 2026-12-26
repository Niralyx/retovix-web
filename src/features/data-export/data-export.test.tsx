import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { strFromU8, unzipSync } from 'fflate';
import { beforeEach, expect, it, vi } from 'vitest';
import { ApiError } from '@/services/api-error';
import * as dom from '@/utils/dom';
import { DownloadDataPage } from './pages/DownloadDataPage';
import { dataExportService } from './services/data-export.service';
import { XlsxWriter } from './utils/xlsx';

const save = vi.spyOn(dom, 'saveFile').mockImplementation(() => undefined);
const part = vi.spyOn(dataExportService, 'part');
beforeEach(() => {
  save.mockClear();
  part.mockReset();
  vi.spyOn(dataExportService, 'overview').mockResolvedValue({
    businessName: 'Siva / Mart', today: '2026-12-26', lists: [{ id: 'items', name: 'Items', columns: ['Item', 'Price'], records: 3 }, { id: 'customers', name: 'Customers', columns: ['Name'], records: 1 }],
  });
});
const show = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><DownloadDataPage /></QueryClientProvider>);
const bytesOf = (file: Blob) => new Promise<Uint8Array>((resolve) => {
  const reader = new FileReader();
  reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
  reader.readAsArrayBuffer(file);
});
const open = async (file: Blob) => Object.fromEntries(Object.entries(unzipSync(await bytesOf(file))).map(([name, bytes]) => [name, strFromU8(bytes)]));

it('reads every part of every list into one file', async () => {
  part.mockImplementation((list, after) => Promise.resolve(
    list === 'customers' ? { rows: [['=1+1 & <Co>']], records: 1, next: null } : after ? { rows: [['Soap', 45.5]], records: 1, next: null } : { rows: [['Rice', 90], ['Tea', null]], records: 2, next: 'i2' },
  ));
  show();
  await userEvent.click(await screen.findByRole('button', { name: 'Download My Data' }));
  expect(await screen.findByText(/Your file is ready/)).toBeVisible();
  expect(part.mock.calls.map(([list, after]) => [list, after])).toEqual([['items', null], ['items', 'i2'], ['customers', null]]);
  const [name, blob] = save.mock.calls[0] ?? [];
  expect(name).toBe('Siva Mart 2026-12-26.xlsx');
  const files = await open(blob as Blob);
  expect(files['xl/workbook.xml']).toContain('<sheet name="Items" sheetId="1" r:id="rId1"/><sheet name="Customers" sheetId="2" r:id="rId2"/>');
  expect(files['xl/worksheets/sheet1.xml']).toContain('<row r="4"><c r="A4" t="inlineStr"><is><t xml:space="preserve">Soap</t></is></c><c r="B4"><v>45.5</v></c></row>');
  // Text, not a formula.
  expect(files['xl/worksheets/sheet2.xml']).toContain('<t xml:space="preserve">=1+1 &amp; &lt;Co&gt;</t>');
  for (const xml of Object.values(files)) expect(new DOMParser().parseFromString(xml, 'application/xml').querySelector('parsererror')).toBeNull();
});

it('saves nothing after a failure, and can try again', async () => {
  part.mockRejectedValueOnce(new ApiError('Could not reach the server.', { kind: 'network' })).mockResolvedValue({ rows: [], records: 0, next: null });
  show();
  await userEvent.click(await screen.findByRole('button', { name: 'Download My Data' }));
  expect(await screen.findByText(/The file was not made\. Could not reach/)).toBeVisible();
  expect(save).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Download My Data' }));
  await waitFor(() => expect(save).toHaveBeenCalledOnce());
});

it('stops when the owner cancels', async () => {
  part.mockImplementation((_list, _after, signal) => new Promise((_resolve, reject) => signal?.addEventListener('abort', () => reject(signal.reason as Error))));
  show();
  await userEvent.click(await screen.findByRole('button', { name: 'Download My Data' }));
  expect(await screen.findByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.getByRole('button', { name: 'Download My Data' })).toBeVisible();
  expect(save).not.toHaveBeenCalled();
});

it('continues on a new sheet when one is full, and drops characters that break the file', async () => {
  const writer = new XlsxWriter(3);
  writer.startSheet('Bills', ['Number']);
  writer.addRows([['1'], ['2\u0000\ud800'], ['3']]);
  const files = await open(writer.finish());
  expect(files['xl/workbook.xml']).toContain('name="Bills 2"');
  expect(files['xl/worksheets/sheet1.xml']).toContain('>2</t>');
  expect(files['xl/worksheets/sheet2.xml']).toContain('<row r="2"><c r="A2" t="inlineStr"><is><t xml:space="preserve">3</t></is></c></row>');
});
