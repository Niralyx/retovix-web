import type { ReactNode } from 'react';

/** The buttons of a full-page form. Stays visible while the form scrolls. */
export const FormFooter = ({ children }: { children: ReactNode }) => (
  <div className="sticky bottom-0 z-(--z-sticky) mt-auto flex flex-wrap items-center gap-3 border-t border-line bg-surface px-4 py-3 md:px-6">{children}</div>
);
