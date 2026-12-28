import type { LabelSize } from '../data/label-sizes';
import type { LabelItem } from '../services/labels.service';
import { codeOf } from '../utils/label-code';

export interface LabelLook {
  size: LabelSize;
  /** Empty: not on the label. */
  shop: string;
  price: boolean;
  mrp: boolean;
  format: (amount: number) => string;
}

const text = (size: number) => ({ fontSize: `${size}mm`, lineHeight: 1.15 });

/** One label in its real size. */
export function Label({ item, look: { size, shop, price, mrp, format } }: { item: LabelItem; look: LabelLook }) {
  const code = codeOf(item, size);
  const amount = price && item.price !== null ? `${format(item.price)}${item.decimals > 0 && item.unit ? ` / ${item.unit}` : ''}` : '';
  const most = mrp && item.mrp !== null ? `MRP ${format(item.mrp)}` : '';
  return (
    <div className="flex flex-col items-center overflow-hidden bg-surface text-center text-print" style={{ width: `${size.width}mm`, height: `${size.height}mm`, padding: '1.2mm 1mm' }}>
      {shop && <p className="max-w-full shrink-0 truncate" style={text(2.2)}>{shop}</p>}
      <p className={code ? 'max-w-full shrink-0 truncate font-semibold' : 'my-auto line-clamp-3 max-w-full font-semibold break-words'} style={text(code ? 2.7 : 3.6)}>{item.name}</p>
      {code && (
        <>
          <svg role="img" aria-label={`Barcode ${code.text}`} className="min-h-0 flex-1" style={{ width: `${code.width}mm`, marginBlock: '0.4mm' }} viewBox={`0 0 ${code.modules.length} 1`} preserveAspectRatio="none" shapeRendering="crispEdges">
            <path fill="currentColor" d={[...code.modules.matchAll(/1+/g)].map((bar) => `M${bar.index} 0h${bar[0].length}v1h-${bar[0].length}z`).join('')} />
          </svg>
          <p className="max-w-full shrink-0 truncate tabular-nums" style={text(2.2)}>{code.text}</p>
        </>
      )}
      {(amount || most) && (
        <p className="flex max-w-full shrink-0 items-baseline justify-center whitespace-nowrap tabular-nums" style={{ gap: '1.5mm' }}>
          {most && <span style={text(2.4)}>{most}</span>}{amount && <span className="font-semibold" style={text(3.4)}>{amount}</span>}
        </p>
      )}
    </div>
  );
}
