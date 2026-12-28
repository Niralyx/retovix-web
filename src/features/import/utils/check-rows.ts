import type { DecimalMark, FileCell, ImportConfig, ImportField, ImportMapping, ImportRecord, ImportTable, ImportValue } from '../types/import.types';

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
export const fieldsOf = (config: ImportConfig) => config.sections.flatMap((section) => section.fields);

/** Fills the mapping with the headings that fit. A column is used once. */
export function guessMapping(config: ImportConfig, headings: string[]): ImportMapping {
  const names = headings.map(plain);
  const used = new Set<number>();
  return Object.fromEntries(fieldsOf(config).map(({ key, label, aliases = [] }) => {
    const wanted = [label, key, ...aliases].map(plain);
    const at = wanted.map((name) => names.findIndex((heading, i) => heading === name && !used.has(i))).find((i) => i >= 0) ?? null;
    if (at !== null) used.add(at);
    return [key, at];
  }));
}

const FORMATS: Record<DecimalMark, { shape: RegExp; group: string; example: string }> = {
  // Also the Indian way: 12,34,567.89
  '.': { shape: /^-?(\d+|\d{1,3}(,\d{2,3})*,\d{3})(\.\d+)?$/, group: ',', example: '1234567.89' },
  ',': { shape: /^-?(\d+|\d{1,3}(\.\d{3})+)(,\d+)?$/, group: '.', example: '1234567,89' },
};

export function readNumber(cell: FileCell, decimal: DecimalMark): number | undefined {
  if (typeof cell === 'number') return cell;
  const { shape, group } = FORMATS[decimal];
  const text = cell.replace(/^(₹|rs\.?|inr|\$|€|£)/i, '').replace(/[\s%]/g, '');
  return shape.test(text) ? Number(text.replaceAll(group, '').replace(decimal, '.')) : undefined;
}

const YES = new Set(['yes', 'y', 'true', '1', 'on']);
const NO = new Set(['no', 'n', 'false', '0', 'off']);

/** The value for the record, or what is wrong with the cell. */
function readCell(field: ImportField, cell: FileCell, decimal: DecimalMark): { value: ImportValue } | { problem: string } {
  const { label, type = 'text', choices = [], anyChoice, maxLength, min, max, read, validate } = field;
  const written = String(cell).trim();
  const text = read?.(written) ?? written;
  let value: ImportValue = text;
  if (type === 'number') {
    const number = readNumber(cell, decimal);
    if (number === undefined) return { problem: `${label}: "${text}" is not a number like ${FORMATS[decimal].example}` };
    if (min !== undefined && number < min) return { problem: `${label} must be ${min} or more` };
    if (max !== undefined && number > max) return { problem: `${label} must be ${max} or less` };
    value = number;
  } else if (type === 'boolean') {
    const word = text.toLowerCase();
    if (!YES.has(word) && !NO.has(word)) return { problem: `${label}: write Yes or No instead of "${text}"` };
    value = YES.has(word);
  } else if (type === 'choice') {
    const found = choices.find((choice) => [choice.value, choice.label, ...(choice.aliases ?? [])].some((name) => plain(name) === plain(text)));
    if (!found && !anyChoice) {
      const names = choices.map((choice) => choice.label);
      return { problem: `${label}: "${text}" is not known.${names.length <= 6 ? ` Use ${names.join(', ')}.` : ''}` };
    }
    value = found?.value ?? text;
  }
  if (maxLength && typeof value === 'string' && value.length > maxLength) return { problem: `${label} is longer than ${maxLength} letters` };
  const problem = validate?.(value);
  return problem ? { problem } : { value };
}

export interface CheckedRow {
  /** Number of the row in the file. The headings are normally row 1. */
  row: number;
  cells: FileCell[];
  record: ImportRecord;
  problems: string[];
}

export function checkRows(config: ImportConfig, table: ImportTable, mapping: ImportMapping, decimal: DecimalMark): CheckedRow[] {
  const mapped = fieldsOf(config).filter(({ key }) => (mapping[key] ?? null) !== null);
  const seen = new Map<string, number>();
  /** The row that had this first, if there is one. */
  const earlier = (key: string, row: number) => {
    const first = seen.get(key);
    if (first === undefined) seen.set(key, row);
    return first;
  };
  const checked = table.rows.map(({ row, cells }) => {
    const record: ImportRecord = {};
    const problems: string[] = [];
    for (const field of mapped) {
      const cell = cells[mapping[field.key] ?? -1] ?? '';
      if (cell === '') {
        if (field.required) problems.push(`${field.label} is missing`);
        continue;
      }
      const read = readCell(field, cell, decimal);
      if ('problem' in read) problems.push(read.problem);
      else record[field.key] = read.value;
    }
    const same = earlier(JSON.stringify(record), row);
    if (same !== undefined) return { row, cells, record, problems: [`Same as row ${same}`] };
    for (const { key, label, unique } of mapped) {
      if (!unique || record[key] === undefined) continue;
      const first = earlier(`${key} ${String(record[key]).toLowerCase()}`, row);
      if (first !== undefined) problems.push(`${label} ${String(record[key])} is already in row ${first}`);
    }
    const wrong = problems.length ? undefined : config.checkRow?.(record);
    if (wrong) problems.push(wrong);
    return { row, cells, record, problems };
  });
  const together = config.checkTogether?.(checked.filter(({ problems }) => !problems.length));
  return together ? checked.map((line) => (together.has(line.row) ? { ...line, problems: [together.get(line.row) ?? ''] } : line)) : checked;
}

/** The text that finds an existing record. */
export const keyOf = (config: ImportConfig, record: ImportRecord) => (config.keyOf?.(record) ?? String(record[config.matchKey] ?? '')).toLowerCase();

/** The different names in each lookup field, written as they come first. */
export function lookupNames(config: ImportConfig, rows: CheckedRow[]): Record<string, string[]> {
  return Object.fromEntries(fieldsOf(config).filter(({ lookup }) => lookup).flatMap(({ key }) => {
    const names = new Map<string, string>();
    for (const { record } of rows) {
      const name = String(record[key] ?? '');
      if (name && !names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
    }
    return names.size ? [[key, [...names.values()]]] : [];
  }));
}
