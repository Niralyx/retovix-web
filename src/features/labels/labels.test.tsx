import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { openShop } from '@/test/open-shop';
import { LABEL_SIZES } from './data/label-sizes';
import { LabelsPage } from './pages/LabelsPage';
import { labelsService, type LabelItem } from './services/labels.service';
import { barsOf, SIGNS } from './utils/barcode';
import { codeOf, pagesOf } from './utils/label-code';

vi.setConfig({ testTimeout: 30_000 });
vi.mock('./services/labels.service');
const service = vi.mocked(labelsService);
const [wide, narrow, a4] = LABEL_SIZES;

const rice: LabelItem = { variantId: 'v1', name: 'Rice', sku: '', barcode: '', unit: 'Kilogram', decimals: 3, price: 90, mrp: null, onHand: 12.5 };
const soap: LabelItem = { variantId: 'v2', name: 'Soap', sku: 'SOAP', barcode: '8901234567890', unit: 'Piece', decimals: 0, price: 45.5, mrp: 50, onHand: 3 };

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  openShop();
  service.search.mockResolvedValue([rice, soap]);
  service.ofItem.mockResolvedValue([soap]);
  service.makeBarcodes.mockResolvedValue([{ ...rice, barcode: '2000000000022' }]);
  vi.spyOn(window, 'print').mockImplementation(() => undefined);
});

function show(path = '/inventory/labels') {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={[path]}><LabelsPage /></MemoryRouter></QueryClientProvider>);
  return userEvent.setup();
}
const paper = () => document.querySelector<HTMLElement>('.print-area');

it('draws EAN and Code 128', () => {
  // A known example, with the first digit in the turned ones.
  expect(barsOf('5901234123457')?.modules).toBe('10100010110100111011001100100110111101001110101010110011011011001000010101110010011101000100101');
  expect(barsOf('012345678905')).toEqual(barsOf('0012345678905'));
  expect(barsOf('96385074')?.modules).toHaveLength(67);
  // A wrong last digit is no EAN, but it can still be read. In pairs: start, 7 signs, check, stop.
  expect(barsOf('89012345678901')?.modules).toHaveLength(11 * 9 + 13);
  expect(barsOf('8901234567894')?.modules).toHaveLength(11 * 10 + 13);
  // PJJ123C has the check sign 55: 311321.
  expect(barsOf('PJJ123C')?.modules.slice(-24, -13)).toBe('11101000110');
  expect(barsOf('சோப்பு')).toBeNull();
  expect(new Set(SIGNS).size).toBe(106);
  expect(SIGNS.filter((widths) => [...widths].reduce((sum, width) => sum + Number(width), 0) !== 11)).toEqual([]);
});

it('uses a code only when its bars are wide enough for the label', () => {
  expect(codeOf(soap, wide)?.width).toBeCloseTo(95 * 0.375);
  expect(narrow && codeOf(soap, narrow)?.width).toBeCloseTo(95 * 0.25);
  const sku = { barcode: '', sku: 'CAK-106-700G' };
  expect(codeOf(sku, wide)?.text).toBe('CAK-106-700G');
  expect(narrow && codeOf(sku, narrow)).toBeNull();
  expect(codeOf(rice, wide)).toBeNull();
  // Every bar is a whole number of dots, else scanners read wrong numbers.
  for (const size of LABEL_SIZES) {
    const dots = (codeOf(soap, size)?.width ?? 0) / 95 / size.bar.step;
    expect(dots).toBeGreaterThan(1);
    expect(dots).toBeCloseTo(Math.round(dots));
  }
  expect(pagesOf(['a', 'b', 'c'], 4, 3)).toEqual([[null, null, 'a', 'b'], ['c']]);
});

it('adds items, makes a missing barcode and prints', async () => {
  const user = show();
  expect(await screen.findByRole('button', { name: 'Print 0 Labels' })).toBeDisabled();
  const add = async (name: RegExp) => {
    await user.click(screen.getByRole('combobox', { name: /^Add an item/ }));
    await user.click(await screen.findByRole('option', { name }));
  };
  await add(/^Rice/);
  await add(/^Soap/);
  const row = (name: RegExp) => within(screen.getByRole('row', { name }));
  expect(row(/Rice/).getByText('No barcode yet')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Make Barcode' }));
  expect(await row(/Rice/).findByText('2000000000022')).toBeVisible();
  expect(service.makeBarcodes.mock.calls[0]?.[0]).toEqual(['v1']);
  expect(screen.queryByRole('button', { name: 'Make Barcode' })).toBeNull();

  await user.click(row(/Soap/).getByRole('button', { name: 'As in stock: 3' }));
  await user.click(screen.getByRole('button', { name: 'Print 4 Labels' }));
  expect(window.print).toHaveBeenCalledTimes(1);
  const labels = [...(paper()?.querySelectorAll('.break-after-page') ?? [])].map((label) => label.textContent);
  expect(labels).toEqual(['Siva MartRice2000000000022₹90.00 / Kilogram', ...Array.from({ length: 3 }, () => 'Siva MartSoap8901234567890MRP ₹50.00₹45.50')]);
  expect(paper()?.querySelector('style')?.textContent).toContain('size: 50mm 25mm');
  fireEvent(window, new Event('afterprint'));
  await waitFor(() => expect(paper()).toBeNull());
  await user.click(screen.getByRole('button', { name: 'Remove Rice' }));
  expect(screen.getByRole('button', { name: 'Print 3 Labels' })).toBeEnabled();
});

it('starts with one item, on a sheet that is partly used, and remembers the look', async () => {
  localStorage.setItem('labels.size', a4?.id ?? '');
  const user = show('/inventory/labels?item=i2');
  await user.click(await screen.findByRole('checkbox', { name: 'MRP' }));
  expect(service.ofItem).toHaveBeenCalledWith('i2', expect.anything());
  const start = screen.getByRole('spinbutton', { name: /^Start at label/ });
  await user.clear(start);
  await user.type(start, '24');
  await user.tab();
  const count = screen.getByRole('spinbutton', { name: 'Labels of Soap' });
  await user.clear(count);
  await user.type(count, '2');
  await user.click(await screen.findByRole('button', { name: 'Print 2 Labels' }));
  const sheets = [...(paper()?.querySelectorAll('.break-after-page') ?? [])];
  expect(sheets.map((sheet) => sheet.querySelectorAll('.grid > div').length)).toEqual([1, 1]);
  expect(sheets[0]?.querySelectorAll('.grid > span')).toHaveLength(23);
  expect(sheets[0]?.textContent).toBe('Siva MartSoap8901234567890₹45.50');
  expect(localStorage.getItem('labels.hidden')).toBe('mrp');
});
