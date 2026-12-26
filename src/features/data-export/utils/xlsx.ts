import { strToU8, Zip, ZipDeflate } from 'fflate';
import type { Cell } from '../services/data-export.service';

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const DOCUMENT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const FORMAT = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
/** Excel opens no sheet with more rows. */
const MOST_ROWS = 1_048_576;
const MOST_LETTERS = 32_767;

// Characters that XML does not allow would make the whole file unreadable.
// eslint-disable-next-line no-control-regex
const FORBIDDEN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;
const escape = (text: string) => text.slice(0, MOST_LETTERS).replace(FORBIDDEN, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** 0 is A, 26 is AA. */
const letters = (column: number): string => (column < 26 ? '' : letters(Math.floor(column / 26) - 1)) + String.fromCharCode(65 + (column % 26));

/** Text is always text, so a name such as "=1+1" is never calculated. */
function rowXml(cells: Cell[], row: number, bold = false) {
  const xml = cells.map((cell, i) => {
    const start = `<c r="${letters(i)}${row}"${bold ? ' s="1"' : ''}`;
    if (typeof cell === 'number') return `${start}><v>${cell}</v></c>`;
    return cell ? `${start} t="inlineStr"><is><t xml:space="preserve">${escape(cell)}</t></is></c>` : '';
  });
  return `<row r="${row}">${xml.join('')}</row>`;
}

/** Writes an Excel file piece by piece and keeps only the compressed bytes, so that a big shop fits into memory. */
export class XlsxWriter {
  private readonly chunks: BlobPart[] = [];
  private readonly names: string[] = [];
  private readonly zip = new Zip((error, bytes) => {
    if (error) throw error;
    this.chunks.push(bytes as Uint8Array<ArrayBuffer>);
  });
  private sheet: ZipDeflate | null = null;
  private list = { name: '', columns: [] as string[], parts: 0 };
  private row = 0;

  constructor(private readonly mostRows = MOST_ROWS) {}

  startSheet(name: string, columns: string[]) {
    this.list = { name, columns, parts: 0 };
    this.open();
  }

  addRows(rows: Cell[][]) {
    let xml = '';
    for (const cells of rows) {
      if (this.row === this.mostRows) {
        this.sheet?.push(strToU8(xml));
        xml = '';
        this.open();
      }
      xml += rowXml(cells, ++this.row);
    }
    this.sheet?.push(strToU8(xml));
  }

  finish() {
    this.close();
    const each = (text: (name: string, number: number) => string) => this.names.map((name, i) => text(name, i + 1)).join('');
    this.add('xl/workbook.xml', `<workbook xmlns="${MAIN}" xmlns:r="${DOCUMENT}"><sheets>${each((name, n) => `<sheet name="${escape(name)}" sheetId="${n}" r:id="rId${n}"/>`)}</sheets></workbook>`);
    this.add('xl/_rels/workbook.xml.rels', `<Relationships xmlns="${PACKAGE}/relationships">${each((_, n) => `<Relationship Id="rId${n}" Type="${DOCUMENT}/worksheet" Target="worksheets/sheet${n}.xml"/>`)}<Relationship Id="rId0" Type="${DOCUMENT}/styles" Target="styles.xml"/></Relationships>`);
    this.add('xl/styles.xml', `<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
    this.add('_rels/.rels', `<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${DOCUMENT}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
    this.add('[Content_Types].xml', `<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${FORMAT}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${FORMAT}.styles+xml"/>${each((_, n) => `<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="${FORMAT}.worksheet+xml"/>`)}</Types>`);
    this.zip.end();
    return new Blob(this.chunks, { type: `${FORMAT}.sheet` });
  }

  private open() {
    this.close();
    const { name, columns } = this.list;
    this.list.parts += 1;
    this.names.push(this.list.parts > 1 ? `${name} ${this.list.parts}` : name);
    this.sheet = new ZipDeflate(`xl/worksheets/sheet${this.names.length}.xml`, { level: 6 });
    this.zip.add(this.sheet);
    this.row = 1;
    this.sheet.push(strToU8(`${HEAD}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols><col min="1" max="${columns.length}" width="18" customWidth="1"/></cols><sheetData>${rowXml(columns, 1, true)}`));
  }

  private close() {
    this.sheet?.push(strToU8('</sheetData></worksheet>'), true);
    this.sheet = null;
  }

  private add(path: string, xml: string) {
    const file = new ZipDeflate(path, { level: 6 });
    this.zip.add(file);
    file.push(strToU8(HEAD + xml), true);
  }
}
