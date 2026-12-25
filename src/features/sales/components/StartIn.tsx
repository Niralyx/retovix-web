import { useEffect, useRef } from 'react';

/** Last in a form: puts the cursor into a field once the form is there. A dialog around it needs `initialFocus={-1}`. */
export function StartIn({ focus }: { focus: () => void }) {
  const first = useRef(focus);
  useEffect(() => first.current(), []);
  return null;
}
