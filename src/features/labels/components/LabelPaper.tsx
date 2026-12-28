import type { LabelItem } from '../services/labels.service';
import { pagesOf } from '../utils/label-code';
import { Label, type LabelLook } from './Label';

interface LabelPaperProps {
  /** Each as often as it is printed. */
  labels: LabelItem[];
  look: LabelLook;
  /** Place of the first free label on the first sheet, from 1. */
  first: number;
}

/** The labels as they go to the printer. The paper has their size and no margins, because every millimetre counts. */
export function LabelPaper({ labels, look, first }: LabelPaperProps) {
  const { width, height, page } = look.size;
  return (
    <>
      <style>{`@page { size: ${page.width}mm ${page.height}mm; margin: 0; }`}</style>
      {pagesOf(labels, page.columns * page.rows, first).map((places, i) => (
        <div
          key={i} className="break-after-page overflow-hidden last:break-after-auto"
          // A bit less than the paper, else rounding makes an empty page after each one.
          style={{ width: `${page.width}mm`, height: `${page.height - 0.2}mm`, paddingLeft: `${page.left}mm`, paddingTop: `${page.top}mm` }}
        >
          <div className="grid" style={{ gridTemplateColumns: `repeat(${page.columns}, ${width}mm)`, gridAutoRows: `${height}mm`, columnGap: `${page.gap}mm` }}>
            {places.map((item, place) => (item ? <Label key={place} item={item} look={look} /> : <span key={place} />))}
          </div>
        </div>
      ))}
    </>
  );
}
