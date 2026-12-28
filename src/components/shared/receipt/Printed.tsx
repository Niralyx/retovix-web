import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Not on the screen, and the only thing on paper: see `print-area` in base.css. Print it with `window.print()`. */
export function Printed({ children }: { children: ReactNode }) {
  return createPortal(<div aria-hidden className="print-area">{children}</div>, document.body);
}
