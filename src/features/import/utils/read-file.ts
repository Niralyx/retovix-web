import { parseCsv } from '@/utils/parse-csv';
import type { FileCell, ImportTable } from '../types/import.types';

export const MAX_FILE_SIZE = 25 * 1024 * 1024;
/** The limit of the server. */
export const MAX_ROWS = 20_000;
export const ACCEPT = '.csv,.tsv,.xlsx';
export const ENCODINGS = [
  { value: 'utf-8', label: 'UTF-8 (Unicode)' }, { value: 'utf-16le', label: 'UTF-16 (Unicode)' }, { value: 'windows-1252', label: 'Windows-1252 (Western Europe)' },
  { value: 'iso-8859-2', label: 'ISO-8859-2 (Central Europe)' }, { value: 'windows-1251', label: 'Windows-1251 (Cyrillic)' }, { value: 'windows-1256', label: 'Windows-1256 (Arabic)' },
  { value: 'gb18030', label: 'GB18030 (Simplified Chinese)' }, { value: 'big5', label: 'Big5 (Traditional Chinese)' }, { value: 'shift_jis', label: 'Shift-JIS (Japanese)' }, { value: 'euc-kr', label: 'EUC-KR (Korean)' },
];

/** Its message is written for the person. */
export class ImportFileError extends Error {}

export const isExcel = (file: File) => /\.xlsx$/i.test(file.name);

/** A message for the person, or undefined when the file can be read. */
export function fileProblem(file: File): string | undefined {
  if (/\.xls$/i.test(file.name)) return 'This is an old Excel file. Save it as .xlsx or .csv and choose it again.';
  if (!/\.(csv|tsv|xlsx)$/i.test(file.name)) return 'Choose a CSV, TSV or XLSX file.';
  if (file.size > MAX_FILE_SIZE) return 'The file is larger than 25 MB. Split it into smaller files.';
  return file.size ? undefined : 'The file is empty.';
}

/** Throws an ImportFileError when the file cannot be used. */
export async function readImportFile(file: File, encoding: string): Promise<ImportTable> {
  const lines = isExcel(file) ? await readExcel(file) : await readText(file, encoding);
  const filled = lines.map((cells, i) => ({ row: i + 1, cells })).filter(({ cells }) => cells.some((cell) => cell !== ''));
  const [head, ...rows] = filled;
  if (!head) throw new ImportFileError('The file is empty.');
  if (!rows.length) throw new ImportFileError('The file has headings but no rows below them.');
  if (rows.length > MAX_ROWS) throw new ImportFileError(`The file has ${rows.length.toLocaleString('en')} rows. Split it into files of at most ${MAX_ROWS.toLocaleString('en')} rows.`);
  // A column without a heading can still be chosen.
  const width = Math.max(...[head, ...rows.slice(0, 100)].map(({ cells }) => cells.length));
  return { headings: Array.from({ length: width }, (_, i) => String(head.cells[i] ?? '') || `Column ${i + 1}`), rows };
}

async function readText(file: File, encoding: string): Promise<FileCell[][]> {
  const text = new TextDecoder(encoding).decode(await file.arrayBuffer());
  // The decoder writes this sign where the bytes make no letter.
  if (text.includes(String.fromCharCode(0xfffd))) throw new ImportFileError('Some letters cannot be read. Choose another character encoding.');
  return parseCsv(text);
}

async function readExcel(file: File): Promise<FileCell[][]> {
  const { readSheet } = await import('read-excel-file/browser');
  try {
    const rows = await readSheet(file);
    return rows.map((row) => row.map((cell) => {
      if (cell === null) return '';
      if (cell instanceof Date) return cell.toISOString().slice(0, 10);
      return typeof cell === 'number' ? cell : String(cell).trim();
    }));
  } catch {
    throw new ImportFileError('This Excel file cannot be opened. It may be damaged or have a password.');
  }
}
