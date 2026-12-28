/** All in millimetres. */
export interface LabelSize {
  id: string;
  name: string;
  width: number;
  height: number;
  /** The paper. On a roll it is one label. */
  page: { width: number; height: number; columns: number; rows: number; left: number; top: number; gap: number };
  /** The widest and the thinnest bar. Each is a whole number of printer dots, else some get thicker than others and are read wrong. */
  bar: { most: number; least: number; step: number };
}

/** 8 dots a millimetre. */
const LABEL_PRINTER = { most: 0.375, least: 0.25, step: 0.125 };
/** 300 dots an inch, or 600. */
const DOT = 25.4 / 300;
const OFFICE_PRINTER = { most: 4 * DOT, least: 3 * DOT, step: DOT };
const roll = (width: number, height: number): LabelSize => ({ id: `roll-${width}x${height}`, name: `Label printer: ${width} × ${height} mm`, width, height, page: { width, height, columns: 1, rows: 1, left: 0, top: 0, gap: 0 }, bar: LABEL_PRINTER });
const sheet = (width: number, height: number, columns: number, rows: number, left: number, top: number, gap: number): LabelSize => ({
  id: `a4-${columns * rows}`, name: `A4 sheet: ${columns * rows} labels, ${width} × ${height} mm`, width, height, page: { width: 210, height: 297, columns, rows, left, top, gap }, bar: OFFICE_PRINTER,
});

/** The usual ones in shops for stationery. */
export const LABEL_SIZES: [LabelSize, ...LabelSize[]] = [roll(50, 25), roll(38, 25), sheet(63.5, 33.9, 3, 8, 7.25, 12.9, 2.5), sheet(48.5, 25.4, 4, 10, 8, 21.5, 0), sheet(38.1, 21.2, 5, 13, 4.75, 10.7, 2.5)];
