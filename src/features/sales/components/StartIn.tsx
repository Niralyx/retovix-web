import { useEffect, useRef } from 'react';

/** Last in a dialog with `initialFocus={-1}`: puts the cursor into a field once the dialog is there. */
export function StartIn({ focus }: { focus: () => void }) {
  const first = useRef(focus);
  useEffect(() => first.current(), []);
  return null;
}
