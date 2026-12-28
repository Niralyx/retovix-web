export type ImportValue = string | number | boolean;
export type ImportRecord = Record<string, ImportValue>;

export interface ImportChoice {
  value: string;
  label: string;
  /** Other words for it in a file, such as "pcs". */
  aliases?: string[];
}

/** One field of a module that a column of the file can fill. */
export interface ImportField {
  key: string;
  label: string;
  /** Text is the default. Boolean reads yes/no, true/false and 1/0. */
  type?: 'text' | 'number' | 'boolean' | 'choice';
  /** The column must be chosen, and every row needs a value. */
  required?: boolean;
  /** Other headings that mean the same, such as "Rate" for the selling price. */
  aliases?: string[];
  choices?: ImportChoice[];
  /** Other words than the choices are taken as they are. */
  anyChoice?: boolean;
  /** These are records of their own, such as categories. New ones are offered to be created. Never use it on a required field. */
  lookup?: string;
  /** Only once in the file. */
  unique?: boolean;
  maxLength?: number;
  min?: number;
  max?: number;
  /** Writes a text the usual way, such as a phone number, before it is checked and compared. */
  read?: (text: string) => string;
  validate?: (value: ImportValue) => string | undefined;
  /** In the sample file. */
  sample?: string;
}

export interface ImportSection {
  title: string;
  fields: ImportField[];
}

/** A module that can import, with the addresses of its pages. */
export interface ImportModule {
  /** For the server: "items". */
  id: string;
  /** In titles and texts: "Items". */
  name: string;
  /** "item" */
  noun: string;
  /** For texts when the name has no plural: "stock entries" for "Opening Stock". */
  plural?: string;
  /** First keys of the queries that an import changes. Without it: the id. */
  refresh?: string[];
  paths: {
    /** Where its records are listed. */
    list: string;
    start: string;
    history: string;
    /** With ":importId". */
    result: string;
  };
}

/** Everything that differs from module to module. Keep it outside the component or in useMemo. */
export interface ImportConfig {
  module: ImportModule;
  sections: ImportSection[];
  /** The field that finds an existing record, such as "sku". */
  matchKey: string;
  /** When more than that field finds a record, such as SKU and store. */
  keyOf?: (record: ImportRecord) => string;
  tips?: string[];
  /** More rows for the sample file, by field key. */
  samples?: Record<string, string>[];
  /** Rules between the fields of a row. */
  checkRow?: (record: ImportRecord) => string | undefined;
  /** Rules between rows. Gets the rows without problems, answers with a problem by row number. */
  checkTogether?: (rows: { row: number; record: ImportRecord }[]) => Map<number, string>;
}

export type DuplicateHandling = 'skip' | 'overwrite';

/** A field of the import, kept with it so that its rows can be written to a file again. */
export interface ImportedField {
  key: string;
  label: string;
  /** Label for each choice. */
  choices?: Record<string, string>;
}

export interface ImportRequest {
  module: string;
  fileName: string;
  duplicates: DuplicateHandling;
  fields: ImportedField[];
  decimal: DecimalMark;
  /** Fields whose new names may be created. Other new names are left empty. */
  createNames: string[];
  /** Rows that had problems in the preview and were not sent. */
  leftOut: number;
  records: { row: number; values: ImportRecord }[];
}

/** The answer before an import. Keys are compared without upper and lower case. */
export interface ImportCheck {
  existing: string[];
  newNames: Record<string, string[]>;
}

export interface ImportSummary {
  id: string;
  module: string;
  fileName: string;
  status: 'queued' | 'running' | 'done' | 'failed';
  createdAt: string;
  createdBy: string;
  duplicates: DuplicateHandling;
  total: number;
  processed: number;
  added: number;
  updated: number;
  skipped: number;
  failed: number;
  leftOut: number;
  /** For some days after it ended. */
  canUndo: boolean;
  /** Kept: records that are already used, for example in a sale. */
  undone: { at: string; removed: number; kept: number } | null;
}

export interface ImportProblem {
  row: number;
  kind: 'skipped' | 'failed';
  message: string;
  values: ImportRecord;
}

export interface ImportJob extends ImportSummary {
  fields: ImportedField[];
  decimal: DecimalMark;
  problems: ImportProblem[];
}

export interface ImportPage {
  items: ImportSummary[];
  total: number;
}

/** Column number for each field key. */
export type ImportMapping = Record<string, number | null>;
export type DecimalMark = '.' | ',';
export type FileCell = string | number;

export interface ImportTable {
  headings: string[];
  /** Without the headings and without empty rows. */
  rows: { row: number; cells: FileCell[] }[];
}
